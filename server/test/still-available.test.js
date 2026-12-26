// "Is this home still available?": when sellers are asked, when a home leaves the search, who may
// answer, and what the link in the email can and can't do. Run: npm run test:server
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import jwt from "jsonwebtoken";
import { ROLES } from "@realestate/shared";
import { startTestApi } from "./testApi.js";

let api, seller, otherSeller, buyer, admin, service;

before(async () => {
  api = await startTestApi("available");
  seller = await api.addUser(ROLES.SELLER);
  otherSeller = await api.addUser(ROLES.SELLER);
  buyer = await api.addUser(ROLES.BUYER);
  admin = await api.addUser(ROLES.ADMIN);
  service = await import("../src/modules/still-available/still-available.service.js");
});
after(() => api.stop());
beforeEach(() => api.db.query("DELETE FROM notifications; DELETE FROM listings"));

// A listing that was confirmed `days` days ago
async function addListing({ days = 0, status = "live", sample = false } = {}) {
  const { rows } = await api.db.query(
    `INSERT INTO listings (seller_id, title, type, status, price, district, is_sample, last_confirmed_at)
     VALUES ($1, 'Test house', 'sale', $2, 100, 'Lalitpur', $3, now() - make_interval(days => $4))
     RETURNING id`,
    [seller.id, status, sample, days],
  );
  return rows[0].id;
}

// Moves a listing and its reminders into the past, as if so many days went by
const letDaysPass = (days) =>
  api.db.query(
    `UPDATE listings SET last_confirmed_at = last_confirmed_at - make_interval(days => ${days});
     UPDATE availability_reminders SET confirmed_at = confirmed_at - make_interval(days => ${days}),
            created_at = created_at - make_interval(days => ${days}),
            expires_at = expires_at - make_interval(days => ${days})`,
  );

const statusOf = async (id) =>
  (await api.db.query("SELECT status FROM listings WHERE id = $1", [id])).rows[0].status;
const remindersOf = async (id) =>
  (
    await api.db.query("SELECT * FROM availability_reminders WHERE listing_id = $1 ORDER BY id", [
      id,
    ])
  ).rows;
const bellOf = async (user) =>
  (await api.db.query("SELECT kind FROM notifications WHERE user_id = $1 ORDER BY id", [user.id]))
    .rows;
const inSearch = async (id) =>
  (await api.call("GET", "/api/listings")).body.items.some((item) => item.id === id);
const NOTHING = { first: 0, second: 0, hidden: 0 };

async function linkFor(id) {
  const [reminder] = (await remindersOf(id)).slice(-1);
  return service.makeLinkToken({ id: reminder.id, expiresAt: reminder.expires_at });
}

describe("the check", () => {
  test("asks on day 25 and 30, hides on day 35, and never before", async () => {
    const id = await addListing({ days: 24 });
    assert.deepEqual(await service.runAvailabilityCheck(), NOTHING);
    await letDaysPass(1); // day 25
    assert.deepEqual(await service.runAvailabilityCheck(), { ...NOTHING, first: 1 });
    await letDaysPass(4); // day 29
    assert.deepEqual(await service.runAvailabilityCheck(), NOTHING);
    await letDaysPass(1); // day 30
    assert.deepEqual(await service.runAvailabilityCheck(), { ...NOTHING, second: 1 });
    await letDaysPass(4); // day 34
    assert.deepEqual(await service.runAvailabilityCheck(), NOTHING);
    assert.equal(await inSearch(id), true);
    await letDaysPass(1); // day 35
    assert.deepEqual(await service.runAvailabilityCheck(), { ...NOTHING, hidden: 1 });
    assert.equal(await statusOf(id), "unconfirmed");
    assert.equal(await inSearch(id), false);
    assert.deepEqual(
      (await bellOf(seller)).map((n) => n.kind),
      ["availability_reminder", "availability_reminder", "listing_unconfirmed"],
    );
  });

  test("sends nothing twice: run again, and twice at the same moment", async () => {
    const id = await addListing({ days: 25 });
    const both = await Promise.all([
      service.runAvailabilityCheck(),
      service.runAvailabilityCheck(),
    ]);
    assert.equal(both[0].first + both[1].first, 1);
    assert.deepEqual(await service.runAvailabilityCheck(), NOTHING);
    assert.equal((await remindersOf(id)).length, 1);
    assert.equal((await bellOf(seller)).length, 1);
  });

  test("after a long break the seller still gets both reminders and time to answer", async () => {
    const id = await addListing({ days: 90 });
    assert.deepEqual(await service.runAvailabilityCheck(), { ...NOTHING, first: 1 });
    assert.deepEqual(await service.runAvailabilityCheck(), NOTHING);
    await letDaysPass(4);
    assert.deepEqual(await service.runAvailabilityCheck(), { ...NOTHING, second: 1 });
    await letDaysPass(3);
    assert.deepEqual(await service.runAvailabilityCheck(), NOTHING);
    await letDaysPass(1);
    assert.deepEqual(await service.runAvailabilityCheck(), { ...NOTHING, hidden: 1 });
    assert.equal(await statusOf(id), "unconfirmed");
  });

  test("leaves samples and homes that are not live alone", async () => {
    await addListing({ days: 90, sample: true });
    for (const status of ["draft", "awaiting_scan", "paused", "closed", "archived"]) {
      await addListing({ days: 90, status });
    }
    assert.deepEqual(await service.runAvailabilityCheck(), NOTHING);
  });
});

describe("the answer on the dashboard", () => {
  const answer = (id, as, value) =>
    api.call("PATCH", `/api/listings/${id}/still-available`, { as, body: { answer: value } });

  test("one click brings a hidden home back and the days start again", async () => {
    const id = await addListing({ days: 60, status: "unconfirmed" });
    const { status, body } = await answer(id, seller, "available");
    assert.equal(status, 200);
    assert.equal(body.status, "live");
    assert.equal(await inSearch(id), true);
    assert.deepEqual(await service.runAvailabilityCheck(), NOTHING);
  });

  test("sold and pause take it out of the search, and nothing is deleted", async () => {
    const id = await addListing();
    for (const value of ["closed", "paused"]) {
      assert.equal((await answer(id, seller, value)).body.status, value);
      assert.equal(await inSearch(id), false);
      assert.equal((await api.call("GET", `/api/listings/${id}`)).body.listing.status, value);
    }
    assert.equal((await answer(id, seller, "available")).body.status, "live");
  });

  test("only the seller who owns it may answer", async () => {
    const id = await addListing({ days: 26 });
    assert.equal((await answer(id, undefined, "paused")).status, 401);
    assert.equal((await answer(id, buyer, "paused")).status, 403);
    assert.equal((await answer(id, admin, "paused")).status, 403);
    assert.equal((await answer(id, otherSeller, "paused")).status, 403);
    assert.equal((await answer(id, seller, "archived")).status, 400);
    assert.equal(await statusOf(id), "live");
  });

  test("a seller can't bring back what an admin hid, nor publish a draft", async () => {
    for (const status of ["archived", "draft", "awaiting_scan"]) {
      const id = await addListing({ status });
      assert.equal((await answer(id, seller, "available")).status, 409);
      assert.equal(await statusOf(id), status);
    }
  });

  test("a hidden home can be opened, but not booked", async () => {
    const id = await addListing({ status: "unconfirmed" });
    assert.equal((await api.call("GET", `/api/listings/${id}`)).status, 200);
    const booking = { listingId: id, kind: "viewing", date: "2099-01-01", viewingTime: "morning" };
    assert.equal(
      (await api.call("POST", "/api/bookings", { as: buyer, body: booking })).status,
      409,
    );
    const archived = await addListing({ status: "archived" });
    assert.equal((await api.call("GET", `/api/listings/${archived}`)).status, 404);
  });
});

describe("the link in the email", () => {
  const check = (token) => api.call("POST", "/api/still-available/check", { body: { token } });
  const answer = (token, value = "available") =>
    api.call("POST", "/api/still-available/answer", { body: { token, answer: value } });

  test("opening it changes nothing, however often", async () => {
    const id = await addListing({ days: 26 });
    await service.runAvailabilityCheck();
    const token = await linkFor(id);
    for (let i = 0; i < 3; i++) {
      const { status, body } = await check(token);
      assert.equal(status, 200);
      assert.deepEqual(body.listing, { id, title: "Test house", type: "sale", status: "live" });
    }
    assert.equal((await remindersOf(id))[0].used_at, null);
    assert.equal(await statusOf(id), "live");
  });

  test("works once, also when pressed twice at the same moment", async () => {
    const id = await addListing({ days: 26 });
    await service.runAvailabilityCheck();
    const token = await linkFor(id);
    const both = await Promise.all([answer(token, "paused"), answer(token, "paused")]);
    assert.deepEqual(both.map((r) => r.status).sort(), [200, 410]);
    assert.equal((await check(token)).status, 410);
    assert.equal((await answer(token)).status, 410);
    assert.equal(await statusOf(id), "paused");
  });

  test("an answer on the dashboard, or by a newer link, closes the older links", async () => {
    const id = await addListing({ days: 26 });
    await service.runAvailabilityCheck();
    const first = await linkFor(id);
    await letDaysPass(5);
    await service.runAvailabilityCheck();
    const second = await linkFor(id);
    assert.notEqual(first, second);
    assert.equal((await answer(second)).status, 200);
    assert.equal((await answer(first, "closed")).status, 410);
    assert.equal(await statusOf(id), "live");

    await letDaysPass(25);
    await service.runAvailabilityCheck();
    const third = await linkFor(id);
    const path = `/api/listings/${id}/still-available`;
    await api.call("PATCH", path, { as: seller, body: { answer: "paused" } });
    assert.equal((await answer(third)).status, 410);
    assert.equal(await statusOf(id), "paused");
  });

  test("expires", async () => {
    const id = await addListing({ days: 26 });
    await service.runAvailabilityCheck();
    const [{ id: reminderId }] = await remindersOf(id);
    const old = service.makeLinkToken({ id: reminderId, expiresAt: new Date(Date.now() - 2000) });
    assert.equal((await answer(old)).status, 410);
  });

  test("can't be made up, changed, or mixed up with a login", async () => {
    const id = await addListing({ days: 26 });
    await service.runAvailabilityCheck();
    const [{ id: reminderId }] = await remindersOf(id);
    const token = await linkFor(id);
    const forged = jwt.sign({ reminder: reminderId }, "another secret", {
      audience: "still-available",
    });
    for (const bad of [forged, `${token}x`, "nonsense", "", undefined, seller.token]) {
      assert.equal((await answer(bad)).status, 400);
    }
    // ... and the other way round: the link never logs anyone in
    const asLogin = await api.call("GET", "/api/listings/mine", { as: { token } });
    assert.equal(asLogin.status, 401);
    assert.equal(await statusOf(id), "live");
  });

  test("does not bring back a home an admin hid in the meantime", async () => {
    const id = await addListing({ days: 26 });
    await service.runAvailabilityCheck();
    const token = await linkFor(id);
    await api.db.query("UPDATE listings SET status = 'archived' WHERE id = $1", [id]);
    assert.equal((await answer(token)).status, 409);
    assert.equal(await statusOf(id), "archived");
  });
});

describe("the admin's list", () => {
  const list = (as, filter) =>
    api.call("GET", `/api/admin/listings${filter ? `?filter=${filter}` : ""}`, { as });

  test("filters what nobody confirmed; admins only", async () => {
    const hidden = await addListing({ days: 50, status: "unconfirmed" });
    const asked = await addListing({ days: 27 });
    await addListing({ days: 3 });
    await addListing({ days: 90, sample: true });
    const paused = await addListing({ days: 9, status: "paused" });
    const ids = async (filter) => (await list(admin, filter)).body.items.map((item) => item.id);
    assert.deepEqual(await ids("unconfirmed"), [hidden, asked]);
    assert.deepEqual(await ids("off_market"), [paused]);
    assert.equal((await ids()).length, 5);
    assert.equal((await list(admin, "nonsense")).status, 400);
    assert.equal((await list(seller)).status, 403);
    assert.equal((await list()).status, 401);
  });
});
