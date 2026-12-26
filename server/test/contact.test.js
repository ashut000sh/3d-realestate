// The Contact page, the admin's list of messages, and the time of day of a viewing.
// Run: npm run test:server
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { CONTACT, ROLES } from "@realestate/shared";
import { startTestApi } from "./testApi.js";

let api, admin, buyer, seller;
const MESSAGE = {
  fullName: "  Sita   Rai ",
  email: "sita@example.test",
  topic: "tour",
  message: "The tour does not open on my phone.",
};
const send = (body, as) => api.call("POST", "/api/contact", { as, body });
const list = async (status, as = admin) =>
  api.call("GET", `/api/admin/messages?status=${status}`, { as });

before(async () => {
  api = await startTestApi("contact");
  admin = await api.addUser(ROLES.ADMIN);
  buyer = await api.addUser(ROLES.BUYER);
  seller = await api.addUser(ROLES.SELLER);
});
after(() => api.stop());

describe("messages to the team", () => {
  test("a visitor writes, an admin reads and marks it as answered once", async () => {
    assert.equal((await send(MESSAGE)).status, 201);
    assert.equal((await send({ ...MESSAGE, topic: "home" }, buyer)).status, 201);

    const { items } = (await list("waiting")).body;
    assert.equal(items.length, 2);
    assert.equal(items[0].fullName, "Sita Rai"); // the oldest first, spaces tidied
    assert.equal(items[0].userId, null);
    assert.equal(items[1].userId, buyer.id);

    const path = `/api/admin/messages/${items[0].id}`;
    const { message } = (await api.call("PATCH", path, { as: admin })).body;
    assert.ok(message.answeredAt);
    const again = (await api.call("PATCH", path, { as: admin })).body.message;
    assert.equal(again.answeredAt, message.answeredAt);
    assert.equal((await list("waiting")).body.items.length, 1);
    assert.equal((await list("answered")).body.items.length, 1);
  });

  test("only admins read them", async () => {
    assert.equal((await list("waiting", buyer)).status, 403);
    assert.equal((await list("waiting", null)).status, 401);
    assert.equal((await api.call("PATCH", "/api/admin/messages/1", { as: seller })).status, 403);
  });

  test("what is missing or wrong is refused, and too many tries are stopped", async () => {
    const wrong = [
      { ...MESSAGE, fullName: " " },
      { ...MESSAGE, email: "no address" },
      { ...MESSAGE, topic: "weather" },
      { ...MESSAGE, message: "a".repeat(CONTACT.MESSAGE_MAX_LENGTH + 1) },
    ];
    for (const body of wrong) assert.equal((await send(body)).status, 400);
    let last;
    for (let i = 0; i < CONTACT.PER_HOUR; i++) last = await send(MESSAGE);
    assert.equal(last.status, 429);
  });
});

describe("the time of a viewing", () => {
  test("it is asked for, kept and shown to the seller", async () => {
    const { rows } = await api.db.query(
      `INSERT INTO listings (seller_id, title, district, type, price, status)
       VALUES ($1, 'House in Patan', 'Lalitpur', 'sale', 100, 'live') RETURNING id`,
      [seller.id],
    );
    const booking = { listingId: rows[0].id, kind: "viewing", date: "2099-01-01" };
    const book = (more) =>
      api.call("POST", "/api/bookings", { as: buyer, body: { ...booking, ...more } });
    assert.equal((await book({})).status, 400);
    assert.equal((await book({ viewingTime: "night" })).status, 400);
    assert.equal((await book({ viewingTime: "midday" })).body.booking.viewingTime, "midday");

    const mine = await api.call("GET", "/api/bookings/mine?as=seller", { as: seller });
    assert.equal(mine.body.items[0].viewingTime, "midday");
    const news = await api.call("GET", "/api/notifications", { as: seller });
    assert.match(news.body.notifications[0].body, /around midday/);
  });
});
