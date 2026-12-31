// "Walk together": two people in one 3D tour. A real Socket.IO server on a free port, no database.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { TOGETHER_EVENTS as EVENTS, TOGETHER_NAMESPACE } from "@realestate/shared";
import { Server } from "socket.io";
import { io as connect } from "socket.io-client";
import { registerTogetherSocket } from "../src/modules/together/together.socket.js";

const http = createServer();
const io = new Server(http);
const open = [];
let together;
let address;

before(async () => {
  // The chat refuses everybody without a login. That must not reach the walks
  io.use((_, next) => next(new Error("Not logged in")));
  together = registerTogetherSocket(io, {
    graceMs: 60,
    findListing: async (id) => {
      if (id !== 7) throw Object.assign(new Error("Listing not found"), { status: 404 });
      return { listing: { id } };
    },
  });
  await new Promise((done) => http.listen(0, "127.0.0.1", done));
  address = `http://127.0.0.1:${http.address().port}${TOGETHER_NAMESPACE}`;
});

after(async () => {
  open.forEach((socket) => socket.disconnect());
  together.stop();
  await io.close();
});

async function visitor() {
  const socket = connect(address, { transports: ["websocket"], forceNew: true });
  open.push(socket);
  await new Promise((done, fail) => {
    socket.once("connect", done);
    socket.once("connect_error", fail);
  });
  return socket;
}
const ask = (socket, event, payload) => socket.timeout(2000).emitWithAck(event, payload);
const next = (socket, event) => new Promise((done) => socket.once(event, done));
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
// What a socket hears of an event in this time
async function heard(socket, event, ms, act) {
  const all = [];
  const keep = (value) => all.push(value);
  socket.on(event, keep);
  act();
  await pause(ms);
  socket.off(event, keep);
  return all;
}

async function pair() {
  const [sita, ram] = [await visitor(), await visitor()];
  const started = await ask(sita, EVENTS.START, { listingId: 7, name: "Sita", time: "evening" });
  const joined = await ask(ram, EVENTS.JOIN, { code: started.code, name: "Ram" });
  return { sita, ram, started, joined };
}

test("two people meet in one home without an account", async () => {
  const { started, joined } = await pair();
  assert.match(started.code, /^[a-z2-9]{12}$/);
  assert.equal(joined.listingId, 7);
  assert.equal(joined.time, "evening");
  assert.deepEqual(
    joined.people.map((person) => person.name),
    ["Sita", "Ram"],
  );
});

test("a third person, a wrong code, an unknown home and an empty name are refused", async () => {
  const { started } = await pair();
  const third = await visitor();
  assert.match(
    (await ask(third, EVENTS.JOIN, { code: started.code, name: "Hari" })).error,
    /Two people/,
  );
  assert.match(
    (await ask(third, EVENTS.JOIN, { code: "aaaaaaaaaaaa", name: "Hari" })).error,
    /ended/,
  );
  assert.match(
    (await ask(third, EVENTS.START, { listingId: 8, name: "Hari" })).error,
    /not found/,
  );
  assert.match((await ask(third, EVENTS.START, { listingId: 7, name: "  " })).error, /name/);
});

test("the place reaches only the other person, and nonsense reaches nobody", async () => {
  const { sita, ram } = await pair();
  const place = { p: [1, 1.6, -3], d: [0, 0, -1], mode: "walk", spot: null };
  const own = heard(sita, EVENTS.POSE, 120, () => {});
  const got = next(ram, EVENTS.POSE);
  sita.emit(EVENTS.POSE, place);
  assert.deepEqual(await got, place);
  assert.equal((await own).length, 0);
  const bad = await heard(ram, EVENTS.POSE, 120, () => {
    sita.emit(EVENTS.POSE, { p: [1, 2], d: [0, 0, -1] });
    sita.emit(EVENTS.POSE, { p: ["1", 2, 3], d: [0, 0, -1] });
    sita.emit(EVENTS.POSE, { p: [1e9, 2, 3], d: [0, 0, -1] });
    sita.emit(EVENTS.POSE, null);
  });
  assert.equal(bad.length, 0);
});

test("the time of day and a point go to the other person", async () => {
  const { sita, ram } = await pair();
  const time = next(ram, EVENTS.TIME);
  sita.emit(EVENTS.TIME, { time: "night" });
  assert.deepEqual(await time, { time: "night" });
  const point = next(sita, EVENTS.POINT);
  ram.emit(EVENTS.POINT, { p: [2, 1, 4] });
  assert.deepEqual(await point, { p: [2, 1, 4] });
  const wrong = await heard(ram, EVENTS.TIME, 100, () => sita.emit(EVENTS.TIME, { time: "noon" }));
  assert.equal(wrong.length, 0);
});

test("messages carry the name the server knows and are cut to one line", async () => {
  const { sita, ram, started } = await pair();
  const got = next(ram, EVENTS.MESSAGE);
  sita.emit(EVENTS.MESSAGE, { text: `  Is there room\n here? ${"x".repeat(400)}`, name: "Ram" });
  const message = await got;
  assert.equal(message.name, "Sita");
  assert.equal(message.from, started.you);
  assert.equal(message.text.length, 240);
  assert.ok(message.text.startsWith("Is there room here?"));
});

test("too many places in a second are dropped", async () => {
  const { sita, ram } = await pair();
  const got = await heard(ram, EVENTS.POSE, 300, () => {
    for (let i = 0; i < 200; i += 1) sita.emit(EVENTS.POSE, { p: [i, 0, 0], d: [0, 0, -1] });
  });
  assert.ok(got.length <= 20, `${got.length} arrived`);
});

test("one can go on alone, somebody can come back, and an empty walk is gone", async () => {
  const { sita, ram, started } = await pair();
  const alone = next(sita, EVENTS.PEOPLE);
  ram.disconnect();
  assert.deepEqual(
    (await alone).people.map((person) => person.name),
    ["Sita"],
  );
  const again = await visitor();
  assert.equal((await ask(again, EVENTS.JOIN, { code: started.code, name: "Ram" })).listingId, 7);
  sita.emit(EVENTS.LEAVE);
  again.emit(EVENTS.LEAVE);
  await pause(160);
  assert.equal(together.walks.has(started.code), false);
  const late = await visitor();
  assert.match((await ask(late, EVENTS.JOIN, { code: started.code, name: "Hari" })).error, /ended/);
});
