// The time of day in the 3D tour, through the real API: which way the house stands, the second file
// of a scan, and the time in a shared link. Run: npm run test:server
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { ROLES, SCAN_STATUS } from "@realestate/shared";
import { startTestApi } from "./testApi.js";

const HOME = { title: "House for tests", type: "sale", price: 10000000, district: "Lalitpur" };

let api, seller, otherSeller, buyer, admin, scans;

before(async () => {
  api = await startTestApi("time");
  seller = await api.addUser(ROLES.SELLER);
  otherSeller = await api.addUser(ROLES.SELLER);
  buyer = await api.addUser(ROLES.BUYER);
  admin = await api.addUser(ROLES.ADMIN);
  scans = await import("../src/modules/scans/scans.service.js");
});
after(() => api?.stop());

// A live listing with a tour, and the scan request that made it
async function addHome({ status = SCAN_STATUS.PUBLISHED } = {}) {
  const { body } = await api.call("POST", "/api/listings", { as: seller, body: HOME });
  const { id } = body.listing;
  await api.db.query(
    "UPDATE listings SET status = 'live', tour_url = '/uploads/tours/old.glb' WHERE id = $1",
    [id],
  );
  const { rows } = await api.db.query(
    "INSERT INTO scan_requests (listing_id, seller_id, status) VALUES ($1, $2, $3) RETURNING id",
    [id, seller.id, status],
  );
  return { id, requestId: rows[0].id };
}
const setNorth = (id, northOffsetDegrees, as = seller) =>
  api.call("PATCH", `/api/listings/${id}`, { as, body: { northOffsetDegrees } });
const read = async (id) => (await api.call("GET", `/api/listings/${id}`)).body.listing;

test("a listing starts without a direction and without a second file", async () => {
  const { id } = await addHome();
  const listing = await read(id);
  assert.equal(listing.northOffsetDegrees, null);
  assert.equal(listing.tourLitUrl, null);
});

test("the seller sets, changes and clears the direction; every visitor gets it", async () => {
  const { id } = await addHome();
  for (const degrees of [0, 40, 359, null]) {
    const { status, body } = await setNorth(id, degrees);
    assert.equal(status, 200);
    assert.equal(body.listing.northOffsetDegrees, degrees);
    assert.equal((await read(id)).northOffsetDegrees, degrees);
  }
});

test("wrong directions are refused and change nothing", async () => {
  const { id } = await addHome();
  await setNorth(id, 40);
  for (const wrong of [-1, 360, 12.5, "40", "", true, [40], "north"]) {
    const { status } = await setNorth(id, wrong);
    assert.equal(status, 400, `should refuse ${JSON.stringify(wrong)}`);
  }
  assert.equal((await read(id)).northOffsetDegrees, 40);
});

test("only the owner may set the direction", async () => {
  const { id } = await addHome();
  assert.equal((await setNorth(id, 10, otherSeller)).status, 403);
  assert.equal((await setNorth(id, 10, buyer)).status, 403);
  assert.equal((await setNorth(id, 10, null)).status, 401);
  assert.equal((await read(id)).northOffsetDegrees, null);
});

test("the second file is shown with the tour; a new tour removes it and the direction", async () => {
  const { id, requestId } = await addHome();
  await setNorth(id, 40);
  await scans.attachLitTour(id, "/uploads/tours/old-lit.glb");
  assert.equal((await read(id)).tourLitUrl, "/uploads/tours/old-lit.glb");

  await scans.publishTour(requestId, id, "/uploads/tours/new.glb");
  const listing = await read(id);
  assert.equal(listing.tourUrl, "/uploads/tours/new.glb");
  assert.equal(listing.tourLitUrl, null);
  assert.equal(listing.northOffsetDegrees, null);
});

test("a second file needs an admin and a published tour", async () => {
  const { requestId } = await addHome({ status: SCAN_STATUS.SCANNED });
  const path = `/api/scan-requests/${requestId}/tour/lit`;
  assert.equal((await api.call("POST", path, { as: seller })).status, 403);
  const early = await api.call("POST", path, { as: admin });
  assert.equal(early.status, 400);
  assert.match(early.body.error, /Publish the 3D tour first/);

  const { requestId: published } = await addHome();
  const noFile = await api.call("POST", `/api/scan-requests/${published}/tour/lit`, { as: admin });
  assert.equal(noFile.status, 400);
});

test("a shared tour link keeps the time of day, and only a real one", async () => {
  const { id } = await addHome();
  const target = async (query) => {
    const page = await fetch(`${api.base}/share/listings/${id}${query}`);
    return (await page.text()).match(/location\.replace\("([^"]*)"\)/)[1];
  };
  const tour = `/listings/${id}/tour`;
  assert.ok((await target("?view=tour&time=evening")).endsWith(`${tour}?time=evening`));
  assert.ok((await target("?view=tour&time=night")).endsWith(`${tour}?time=night`));
  assert.ok((await target("?view=tour&time=day")).endsWith(tour));
  assert.ok((await target("?view=tour")).endsWith(tour));
  assert.ok((await target('?view=tour&time="><script>')).endsWith(tour));
  assert.ok((await target("?time=evening")).endsWith(`/listings/${id}`));
});
