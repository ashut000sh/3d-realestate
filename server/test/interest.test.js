// Views, saves and visits: every person counts once a day, and only real people count.
// Run: npm run test:server
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { ROLES, STATS } from "@realestate/shared";
import { isKnownBot } from "../src/utils/bots.js";
import { startTestApi } from "./testApi.js";

let api, seller, admin, buyers, id;

before(async () => {
  api = await startTestApi("interest");
  seller = await api.addUser(ROLES.SELLER);
  admin = await api.addUser(ROLES.ADMIN);
  buyers = [];
  for (let i = 0; i < 4; i++) buyers.push(await api.addUser(ROLES.BUYER));
});
after(() => api.stop());
beforeEach(async () => {
  await api.db.query("DELETE FROM listings");
  const { rows } = await api.db.query(
    `INSERT INTO listings (seller_id, title, type, status, price, district)
     VALUES ($1, 'Test house', 'sale', 'live', 100, 'Lalitpur') RETURNING id`,
    [seller.id],
  );
  id = rows[0].id;
});

const view = async ({ as, key, kind = "page", agent } = {}) =>
  (
    await api.call("POST", `/api/listings/${id}/views`, {
      as,
      agent,
      body: { kind, sessionKey: key },
    })
  ).body.counted;
const interest = async () => (await api.call("GET", `/api/listings/${id}`)).body.interest;
const stats = async () =>
  (await api.call("GET", "/api/listings/mine/stats", { as: seller })).body.items[0];
const dayBefore = () =>
  api.db.query("UPDATE listing_views SET created_at = created_at - interval '1 day'");

describe("counting views", () => {
  test("once a day for each person and kind", async () => {
    assert.equal(await view({ key: "browser-one" }), true);
    assert.equal(await view({ key: "browser-one" }), false);
    assert.equal(await view({ key: "browser-one", kind: "tour" }), true);
    assert.equal(await view({ key: "browser-two" }), true);
    await dayBefore();
    assert.equal(await view({ key: "browser-one" }), true);
    const { last30Days, daily } = await stats();
    assert.equal(last30Days.pageViews, 3);
    assert.equal(last30Days.tourOpens, 1);
    assert.deepEqual(daily.pageViews.slice(-2), [2, 1]);
    assert.deepEqual(daily.tourOpens.slice(-2), [1, 0]);
    assert.equal(daily.pageViews.length, STATS.WINDOW_DAYS);
  });

  test("someone who logs in later is still one person", async () => {
    assert.equal(await view({ key: "browser-one" }), true);
    assert.equal(await view({ key: "browser-one", as: buyers[0] }), false);
    assert.equal(await view({ key: "other-phone", as: buyers[0] }), true);
    assert.equal(await view({ key: "browser-one", as: buyers[0] }), false);
    // Two people who share a computer are two people
    assert.equal(await view({ key: "other-phone", as: buyers[1] }), true);
  });

  test("not the owner, not admins, not known bots", async () => {
    assert.equal(await view({ as: seller, key: "browser-one" }), false);
    assert.equal(await view({ as: admin, key: "browser-two" }), false);
    const google = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
    assert.equal(await view({ key: "browser-three", agent: google }), false);
    assert.equal((await stats()).allTime.pageViews, 0);
  });

  test("an admin's views from before this rule don't count either", async () => {
    await api.db.query(
      "INSERT INTO listing_views (listing_id, viewer_id, kind) VALUES ($1, $2, 'page')",
      [id, admin.id],
    );
    assert.equal((await stats()).allTime.pageViews, 0);
  });

  test("a home that left the search is not counted", async () => {
    await api.db.query("UPDATE listings SET status = 'paused' WHERE id = $1", [id]);
    assert.equal(await view({ key: "browser-one" }), false);
  });

  test("knows bots from browsers", () => {
    for (const bot of [
      "",
      undefined,
      "curl/8.1",
      "Mozilla/5.0 HeadlessChrome/140",
      "bingbot/2.0",
    ]) {
      assert.equal(isKnownBot(bot), true, String(bot));
    }
    for (const person of [
      "Mozilla/5.0 (Linux; Android 11; CUBOT NOTE 20) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Viber/24",
    ]) {
      assert.equal(isKnownBot(person), false, person);
    }
  });
});

describe("the numbers everyone sees", () => {
  test("nothing under 3 leaves the server", async () => {
    await view({ key: "browser-one" });
    await view({ key: "browser-two" });
    assert.deepEqual(await interest(), { views: null, saves: null, visits: null });
    await view({ key: "browser-three" });
    assert.deepEqual(await interest(), { views: 3, saves: null, visits: null });
  });

  test("counts people, not visits to the page, and forgets after 7 days", async () => {
    for (let day = 0; day < 4; day++) {
      await dayBefore();
      await view({ key: "browser-one" }); // the same person every day
    }
    for (const key of ["browser-two", "browser-three"]) await view({ key });
    await view({ key: "browser-one", kind: "tour" });
    assert.equal((await interest()).views, 3);
    for (let day = 0; day < 7; day++) await dayBefore();
    assert.equal((await interest()).views, null);
    assert.equal((await stats()).last30Days.pageViews, 6);
  });

  test("saves and visits: not the owner's or an admin's, not the cancelled ones", async () => {
    for (const person of [...buyers.slice(0, 2), seller, admin]) {
      await api.call("PUT", `/api/saved/${id}`, { as: person });
      await api.db.query(
        `INSERT INTO saved_listings (user_id, listing_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [person.id, id],
      );
    }
    assert.equal((await interest()).saves, null);
    await api.db.query("INSERT INTO saved_listings (user_id, listing_id) VALUES ($1, $2)", [
      buyers[2].id,
      id,
    ]);
    assert.equal((await interest()).saves, 3);

    const ask = (as) =>
      api.call("POST", "/api/bookings", {
        as,
        body: { listingId: id, kind: "viewing", date: "2099-01-01", viewingTime: "morning" },
      });
    for (const person of [buyers[0], buyers[0], buyers[1]]) {
      assert.equal((await ask(person)).status, 201);
    }
    assert.equal((await interest()).visits, null); // two people, one asked twice today
    await ask(buyers[2]);
    assert.equal((await interest()).visits, 3);
    await api.db.query("UPDATE bookings SET status = 'cancelled' WHERE user_id = $1", [
      buyers[2].id,
    ]);
    assert.equal((await interest()).visits, null);
    assert.equal((await stats()).daily.bookings.at(-1), 4); // the seller sees every request
    assert.equal((await stats()).daily.saves.at(-1), 5);
  });

  test("totals only: no names, no ids", async () => {
    for (const key of ["browser-one", "browser-two", "browser-three"]) await view({ key });
    assert.deepEqual(Object.keys(await interest()), ["views", "saves", "visits"]);
  });

  test("a seller sees only their own numbers", async () => {
    const other = await api.addUser(ROLES.SELLER);
    const { body } = await api.call("GET", "/api/listings/mine/stats", { as: other });
    assert.deepEqual(body.items, []);
    assert.equal(
      (await api.call("GET", "/api/listings/mine/stats", { as: buyers[0] })).status,
      403,
    );
  });
});
