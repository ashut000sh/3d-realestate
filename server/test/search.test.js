// The search with words, suggestions while typing, similar homes and alerts for saved searches.
// What the words mean is tested in shared/search-words.test.js. Run: npm run test:server
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { ROLES } from "@realestate/shared";
import { startTestApi } from "./testApi.js";

let api, seller, buyer;
const ids = {};

const HOMES = [
  ["flat", "2BHK flat in Baluwatar", "Baluwatar, near Bhatbhateni", "Kathmandu", "rent", 2, 35000],
  ["house", "3BHK house in Budhanilkantha", "Budhanilkantha", "Kathmandu", "sale", 3, 32500000],
  ["patan", "Newari house in Patan", "Patan", "Lalitpur", "sale", 4, 27500000],
  ["farm", "Farm house in Bharatpur", "Bharatpur", "Chitwan", "sale", 4, 18500000],
];
async function addHome([key, title, address, district, type, bedrooms, price], status = "live") {
  const { rows } = await api.db.query(
    `INSERT INTO listings (seller_id, title, address, district, type, bedrooms, price, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [seller.id, title, address, district, type, bedrooms, price, status],
  );
  ids[key] = rows[0].id;
}
const search = async (query) =>
  (await api.call("GET", `/api/listings?${new URLSearchParams(query)}`)).body;
const found = async (query) => (await search(query)).items.map((item) => item.id);

before(async () => {
  api = await startTestApi("search");
  seller = await api.addUser(ROLES.SELLER);
  buyer = await api.addUser(ROLES.BUYER);
});
after(() => api.stop());
beforeEach(async () => {
  await api.db.query("DELETE FROM listings");
  for (const home of HOMES) await addHome(home);
  await addHome(
    ["draft", "Hidden house in Kathmandu", "Thamel", "Kathmandu", "sale", 3, 1],
    "draft",
  );
});

describe("nothing found: the closest homes", () => {
  const closest = async (query) => (await search(query)).closest;

  test("only when nothing was found", async () => {
    assert.equal(await closest({ district: "Lalitpur" }), undefined);
    assert.equal(await closest({ q: "Patan" }), undefined);
  });

  test("a district without homes: the districts beside it come first", async () => {
    for (const query of [{ district: "Bhaktapur" }, { q: "bhaktapur" }]) {
      const { items, related } = await closest(query);
      assert.equal(related, true);
      assert.equal(items.length, 3);
      assert.ok(!items.some((item) => item.id === ids.farm), "Chitwan is far away");
      assert.ok(!items.some((item) => item.id === ids.draft), "drafts are never shown");
    }
  });

  test("too cheap: the cheapest of this type first, not a monthly rent", async () => {
    const { items } = await closest({ type: "sale", maxPrice: 10000000 });
    assert.deepEqual(
      items.map((item) => item.id),
      [ids.farm, ids.patan, ids.house],
    );
  });

  test("nothing in common: other homes, and it says so", async () => {
    const { items, related } = await closest({ q: "swimming pool" });
    assert.equal(related, false);
    assert.equal(items.length, 3);
  });
});

describe("search with words", () => {
  test("a district, a sentence and a typing mistake", async () => {
    assert.deepEqual((await found({ q: "Kathmandu" })).sort(), [ids.flat, ids.house].sort());
    assert.deepEqual(await found({ q: "3 bedroom house in kathmandu" }), [ids.house]);
    const { items, understood } = await search({ q: "chitwn" });
    assert.deepEqual(
      items.map(({ id }) => id),
      [ids.farm],
    );
    assert.deepEqual(understood.corrected, [{ from: "chitwn", to: "chitwan" }]);
  });
  test("filters count as well, and drafts stay hidden", async () => {
    assert.deepEqual(await found({ q: "house", maxPrice: 20000000 }), [ids.farm]);
    assert.equal((await search({ q: "thamel" })).items.length, 0);
  });
  test("the order that was asked for", async () => {
    assert.deepEqual(await found({ q: "house", sort: "price_low" }), [
      ids.farm,
      ids.patan,
      ids.house,
    ]);
  });
  test("nothing of this type: says where there is something", async () => {
    const { total, understood } = await search({ q: "baluwatar", type: "sale" });
    assert.equal(total, 0);
    assert.deepEqual(understood.otherTypes, [{ type: "rent", total: 1 }]);
  });
  test("nothing fits everything: what comes closest", async () => {
    const { items, understood } = await search({ q: "6 bedroom flat in baluwatar" });
    assert.equal(items[0].id, ids.flat);
    assert.equal(understood.loose, true);
  });
  test("pages", async () => {
    for (let i = 0; i < 13; i++) {
      await addHome([`more${i}`, `Room ${i}`, "Thamel", "Kathmandu", "rent", 1, 9000 + i]);
    }
    const [one, two] = [await search({ q: "thamel" }), await search({ q: "thamel", page: 2 })];
    assert.equal(one.total, 13);
    assert.equal(new Set([...one.items, ...two.items].map(({ id }) => id)).size, 13);
  });
});

test("suggestions while typing", async () => {
  const { body } = await api.call("GET", "/api/listings/suggest?q=bal");
  assert.deepEqual(
    body.items.map(({ kind, label }) => [kind, label]),
    [
      ["area", "Baluwatar"],
      ["home", "2BHK flat in Baluwatar"],
    ],
  );
  const start = await api.call("GET", "/api/listings/suggest");
  assert.deepEqual(
    start.body.items.map(({ label, total }) => [label, total]),
    [
      ["Kathmandu", 2],
      ["Lalitpur", 1],
      ["Chitwan", 1],
    ],
  );
});

test("similar homes: the same type first, never the home itself or a draft", async () => {
  const { body } = await api.call("GET", `/api/listings/${ids.house}/similar`);
  assert.deepEqual(
    body.items.map(({ id }) => id),
    [ids.patan, ids.farm, ids.flat],
  );
  assert.equal((await api.call("GET", `/api/listings/${ids.draft}/similar`)).status, 404);
});

test("a saved search understands the same words", async () => {
  const { alertNewListing } =
    await import("../src/modules/saved-searches/saved-searches.service.js");
  await api.db.query(
    `INSERT INTO saved_searches (user_id, name, filters, alerts) VALUES
       ($1, 'Flats', '{"q":"apartment in kathmandu"}', true),
       ($1, 'Land', '{"q":"land in kaski"}', true)`,
    [buyer.id],
  );
  assert.equal(await alertNewListing(ids.flat), 1);
  assert.equal(await alertNewListing(ids.flat), 0); // once for each home
  assert.equal(await alertNewListing(ids.farm), 0);
});

test("homes by their numbers: in this order, live ones only", async () => {
  await api.db.query(
    "INSERT INTO listing_images (listing_id, url, position) SELECT $1, 'p' || n, n FROM generate_series(1, 7) n",
    [ids.farm],
  );
  const { body } = await api.call(
    "GET",
    `/api/listings/by-ids?ids=${ids.farm},${ids.draft},${ids.flat}`,
  );
  assert.deepEqual(
    body.items.map(({ id }) => id),
    [ids.farm, ids.flat],
  );
  assert.deepEqual(body.items[0].photoUrls, ["p1", "p2", "p3", "p4", "p5"]); // for the card
  assert.deepEqual(body.items[1].photoUrls, []);
  assert.equal((await api.call("GET", "/api/listings/by-ids")).status, 400);
  const many = Array.from({ length: 9 }, (_, i) => i + 1);
  assert.equal((await api.call("GET", `/api/listings/by-ids?ids=${many}`)).status, 400);
});
