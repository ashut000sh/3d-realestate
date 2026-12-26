// Property facts through the real API: saving, clearing, wrong values, who may change them,
// search filters and saved-search alerts. Run: npm run test:server
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { ROLES, currentBsYear } from "@realestate/shared";
import { startTestApi } from "./testApi.js";

const HOME = { title: "House for tests", type: "sale", price: 10000000, district: "Lalitpur" };
const FACTS = {
  roadWidthFt: 13,
  roadType: "blacktopped",
  waterSupply: ["municipal", "boring"],
  facing: "south_east",
  yearBuiltBs: 2075,
  carParking: 1,
  bikeParking: 0,
  landAreaSqft: 1711,
  furnishing: "semi_furnished",
  amenities: ["living_room", "kitchen", "earthquake_resistant"],
};
const NO_FACTS = Object.fromEntries(Object.keys(FACTS).map((key) => [key, null]));
const factsOf = (listing) =>
  Object.fromEntries(Object.keys(FACTS).map((key) => [key, listing[key]]));

let api, seller, otherSeller, buyer;

before(async () => {
  api = await startTestApi("facts");
  seller = await api.addUser(ROLES.SELLER);
  otherSeller = await api.addUser(ROLES.SELLER);
  buyer = await api.addUser(ROLES.BUYER);
});
after(() => api?.stop());

async function addListing(facts = {}, { live = false } = {}) {
  const { status, body } = await api.call("POST", "/api/listings", {
    as: seller,
    body: { ...HOME, ...facts },
  });
  assert.equal(status, 201, body.error);
  if (live) {
    await api.db.query("UPDATE listings SET status = 'live' WHERE id = $1", [body.listing.id]);
  }
  return body.listing;
}

test("a listing without facts works as before: every fact is null", async () => {
  const listing = await addListing();
  assert.deepEqual(factsOf(listing), NO_FACTS);
  assert.equal(listing.sampleFacts, false);
});

test("a listing made before the facts existed can be read and edited", async () => {
  // The columns of 001_init.sql only
  const { rows } = await api.db.query(
    `INSERT INTO listings (seller_id, title, type, status, price, district)
     VALUES ($1, 'Old listing', 'rent', 'live', 20000, 'Kaski') RETURNING id`,
    [seller.id],
  );
  const { status, body } = await api.call("GET", `/api/listings/${rows[0].id}`);
  assert.equal(status, 200);
  assert.deepEqual(factsOf(body.listing), NO_FACTS);
  const edited = await api.call("PATCH", `/api/listings/${rows[0].id}`, {
    as: seller,
    body: { price: 21000 },
  });
  assert.equal(edited.status, 200);
  assert.deepEqual(factsOf(edited.body.listing), NO_FACTS);
});

test("all facts are saved, shown to a logged-out visitor and in Compare", async () => {
  const { id } = await addListing(FACTS, { live: true });
  const one = await api.call("GET", `/api/listings/${id}`);
  assert.deepEqual(factsOf(one.body.listing), FACTS);
  const compared = await api.call("GET", `/api/listings/compare?ids=${id}`);
  assert.deepEqual(factsOf(compared.body.items[0]), FACTS);
});

test("one fact can be changed or cleared, the others stay", async () => {
  const { id } = await addListing(FACTS);
  const patch = (body) => api.call("PATCH", `/api/listings/${id}`, { as: seller, body });
  const changed = await patch({ roadWidthFt: 20.5 });
  assert.deepEqual(factsOf(changed.body.listing), { ...FACTS, roadWidthFt: 20.5 });
  const cleared = await patch({ facing: null, waterSupply: [], carParking: "" });
  assert.deepEqual(factsOf(cleared.body.listing), {
    ...FACTS,
    roadWidthFt: 20.5,
    facing: null,
    waterSupply: null,
    carParking: null,
  });
});

test("wrong values are refused on create and on edit, and nothing is saved", async () => {
  const { id } = await addListing(FACTS);
  const wrong = [
    { roadWidthFt: 0 },
    { roadWidthFt: 201 },
    { roadWidthFt: "wide" },
    { roadWidthFt: true },
    { roadType: "motorway" },
    { waterSupply: "well" },
    { waterSupply: ["well", "rain"] },
    { facing: "up" },
    { yearBuiltBs: 1699 },
    { yearBuiltBs: currentBsYear() + 1 },
    { yearBuiltBs: 2070.5 },
    { carParking: -1 },
    { carParking: 1.5 },
    { bikeParking: 51 },
  ];
  for (const facts of wrong) {
    const [key] = Object.keys(facts);
    const text = JSON.stringify(facts);
    const created = await api.call("POST", "/api/listings", {
      as: seller,
      body: { ...HOME, ...facts },
    });
    assert.equal(created.status, 400, `create ${text}`);
    assert.match(created.body.error, new RegExp(`^${key}: `));
    const edited = await api.call("PATCH", `/api/listings/${id}`, { as: seller, body: facts });
    assert.equal(edited.status, 400, `edit ${text}`);
  }
  const { body } = await api.call("GET", `/api/listings/${id}`, { as: seller });
  assert.deepEqual(factsOf(body.listing), FACTS);
});

test("only the seller who owns the listing can change its facts", async () => {
  const { id } = await addListing(FACTS, { live: true });
  const edit = (as) =>
    api.call("PATCH", `/api/listings/${id}`, { as, body: { carParking: 9 } }).then((r) => r.status);
  assert.equal(await edit(undefined), 401);
  assert.equal(await edit(buyer), 403);
  assert.equal(await edit(otherSeller), 403);
  assert.equal(await edit(seller), 200);
});

test("sample facts lose their mark when the seller changes a fact, not before", async () => {
  const { id } = await addListing(FACTS);
  await api.db.query("UPDATE listings SET sample_facts = true WHERE id = $1", [id]);
  const patch = (body) => api.call("PATCH", `/api/listings/${id}`, { as: seller, body });
  assert.equal((await patch({ price: 5000000 })).body.listing.sampleFacts, true);
  // The mark itself can't be set from outside
  assert.equal((await patch({ sampleFacts: false, price: 1 })).body.listing.sampleFacts, true);
  assert.equal((await patch({ facing: "north" })).body.listing.sampleFacts, false);
});

test("search filters: homes that don't say are left out", async () => {
  await api.db.query("DELETE FROM listings");
  const a = await addListing({ ...FACTS, title: "Wide road" }, { live: true });
  const b = await addListing(
    {
      title: "Narrow road",
      roadWidthFt: 8,
      waterSupply: ["well"],
      facing: "north",
      bikeParking: 2,
    },
    { live: true },
  );
  await addListing({ title: "Says nothing" }, { live: true });
  await addListing({ ...FACTS, title: "Still a draft" });

  const found = async (query) => {
    const { status, body } = await api.call("GET", `/api/listings?${query}`);
    assert.equal(status, 200, body.error);
    assert.equal(body.total, body.items.length);
    return body.items.map((item) => item.id).sort((x, y) => x - y);
  };
  assert.equal((await found("")).length, 3);
  assert.deepEqual(await found("minRoadWidth=8"), [a.id, b.id]);
  assert.deepEqual(await found("minRoadWidth=13"), [a.id]);
  assert.deepEqual(await found("minRoadWidth=13.5"), []);
  assert.deepEqual(await found("waterSupply=well"), [b.id]);
  assert.deepEqual(await found("waterSupply=boring"), [a.id]);
  assert.deepEqual(await found("facing=south_east"), [a.id]);
  assert.deepEqual(await found("parking=car"), [a.id]);
  assert.deepEqual(await found("parking=bike"), [b.id]);
  assert.deepEqual(await found("parking=both"), []);
  assert.deepEqual(await found("minRoadWidth=5&waterSupply=municipal&parking=car"), [a.id]);

  for (const query of ["minRoadWidth=wide", "waterSupply=rain", "facing=up", "parking=boat"]) {
    assert.equal((await api.call("GET", `/api/listings?${query}`)).status, 400, query);
  }
});

test("saved searches with the new filters: the count and the alert agree with the search", async () => {
  await api.db.query("DELETE FROM listings");
  const { alertNewListing } =
    await import("../src/modules/saved-searches/saved-searches.service.js");
  const home = await addListing(FACTS, { live: true });
  const searches = [
    [{ minRoadWidth: 13 }, 1],
    [{ minRoadWidth: 16 }, 0],
    [{ waterSupply: "boring" }, 1],
    [{ waterSupply: "tanker" }, 0],
    [{ facing: "south_east" }, 1],
    [{ facing: "north" }, 0],
    [{ parking: "car" }, 1],
    [{ parking: "bike" }, 0],
    [{ parking: "both" }, 0],
  ];
  for (const [filters, matches] of searches) {
    const person = await api.addUser(ROLES.BUYER);
    const saved = await api.call("POST", "/api/saved-searches", {
      as: person,
      body: { name: "Test", filters },
    });
    const text = JSON.stringify(filters);
    assert.equal(saved.status, 201, saved.body.error);
    assert.deepEqual(saved.body.savedSearch.filters, filters);
    assert.equal(saved.body.savedSearch.matches, matches, `count ${text}`);
    assert.equal(await alertNewListing(home.id), matches, `alert ${text}`);
  }
});
