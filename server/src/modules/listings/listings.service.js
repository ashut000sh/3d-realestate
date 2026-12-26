// LISTINGS service: all database queries for this module live here.
// Controllers call these functions; nothing else touches the listings tables.
import {
  LIMITS,
  LISTING_SORT,
  LISTING_STATUS,
  LISTING_TYPE,
  MARKET_STATUSES,
  PARKING_FILTER,
  PROPERTY_FACT_KEYS,
  ROLES,
  SCAN_STATUS,
  STILL_AVAILABLE,
  knownWords,
  readWords,
  scoreListing,
  scoreLoosely,
  suggestPlaces,
} from "@realestate/shared";
import { query } from "../../config/db.js";
import { httpError } from "../../middleware/errorHandler.js";
import { CLOSEST_COLUMNS, closestHomes } from "./closest.js";

// pg returns NUMERIC columns as strings ("32500000.00"), so turn price into a number.
const toNumber = (value) => (value === null || value === undefined ? null : Number(value));

// Columns shared by ListingSummary and Listing. "l" is the listings table.
// The cover image is the photo with the lowest position (0 = cover).
// Exported for other modules that show listing cards (e.g. saved homes)
// sample_tour = one of the sample tours that come with the website (client/public/tours), not a
// scan of this home. Tours uploaded by our team are in /uploads.
// Trust badges: tour_verified = our team published a scan of it (so never a sample tour);
// seller_verified = an admin checked the seller's documents.
// (SCAN_STATUS.PUBLISHED is a constant, not user input.)
export const SUMMARY_COLUMNS = `
  l.id, l.title, l.type, l.price, l.district, l.lat, l.lng, l.bedrooms, l.area_sqft, l.tour_url,
  (l.tour_url IS NOT NULL) AS has_tour,
  COALESCE(l.tour_url LIKE '/tours/%', false) AS sample_tour,
  (l.tour_url IS NOT NULL AND l.tour_url NOT LIKE '/tours/%' AND
   EXISTS (SELECT 1 FROM scan_requests sr
            WHERE sr.listing_id = l.id AND sr.status = '${SCAN_STATUS.PUBLISHED}')) AS tour_verified,
  EXISTS (SELECT 1 FROM users su
           WHERE su.id = l.seller_id AND su.seller_verified_at IS NOT NULL) AS seller_verified,
  (SELECT url FROM listing_images li
    WHERE li.listing_id = l.id
    ORDER BY li.position, li.id LIMIT 1) AS cover_image_url,
  ARRAY(SELECT url FROM listing_images li
         WHERE li.listing_id = l.id
         ORDER BY li.position, li.id LIMIT ${LIMITS.CARD_PHOTOS}) AS photo_urls`;

const DETAIL_COLUMNS = `${SUMMARY_COLUMNS},
  l.description, l.address, l.bathrooms, l.floors, l.status,
  l.road_width_ft, l.road_type, l.water_supply, l.facing, l.year_built_bs, l.car_parking,
  l.bike_parking, l.land_area_sqft, l.furnishing, l.amenities, l.sample_facts,
  l.tour_lit_url, l.north_offset_degrees, l.created_at, l.seller_id, l.last_confirmed_at, l.is_sample,
  u.full_name AS seller_full_name, u.is_verified AS seller_email_verified,
  COALESCE(
    (SELECT json_agg(li.url ORDER BY li.position, li.id)
       FROM listing_images li WHERE li.listing_id = l.id),
    '[]'::json
  ) AS images`;

// Database row -> ListingSummary (docs/API.md)
export function toSummary(row) {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    price: toNumber(row.price),
    district: row.district,
    coverImageUrl: row.cover_image_url ?? null,
    photoUrls: row.photo_urls,
    hasTour: row.has_tour,
    sampleTour: row.sample_tour,
    tourUrl: row.tour_url,
    bedrooms: row.bedrooms, // null = not provided
    areaSqft: row.area_sqft, // null = not provided
    tourVerified: row.tour_verified,
    sellerVerified: row.seller_verified,
    lat: row.lat,
    lng: row.lng,
  };
}

// Database row -> Listing (docs/API.md)
function toListing(row) {
  return {
    ...toSummary(row),
    description: row.description,
    address: row.address,
    bathrooms: row.bathrooms,
    floors: row.floors,
    // Property facts: null = not provided
    roadWidthFt: toNumber(row.road_width_ft),
    roadType: row.road_type,
    waterSupply: row.water_supply,
    facing: row.facing,
    yearBuiltBs: row.year_built_bs,
    carParking: row.car_parking,
    bikeParking: row.bike_parking,
    landAreaSqft: row.land_area_sqft, // areaSqft is the built-up area
    furnishing: row.furnishing,
    amenities: row.amenities,
    sampleFacts: row.sample_facts, // true = invented for a sample listing
    status: row.status,
    tourLitUrl: row.tour_lit_url, // null = no second file for the time of day
    northOffsetDegrees: row.north_offset_degrees, // null = the seller has not set it
    images: row.images,
    seller: {
      id: row.seller_id,
      fullName: row.seller_full_name,
      verified: row.seller_verified,
      emailVerified: row.seller_email_verified,
    },
    createdAt: row.created_at,
    lastConfirmedAt: lastConfirmed(row),
  };
}

// When the seller last said that the home is available. null for a sample listing, which nobody
// confirms, and for a listing that was not published yet.
const lastConfirmed = (row) =>
  row.is_sample || !MARKET_STATUSES.includes(row.status) ? null : row.last_confirmed_at;

// Every order ends with the id, so homes with the same price keep their place from page to page.
const ORDER_BY = {
  [LISTING_SORT.NEWEST]: "l.created_at DESC, l.id DESC",
  [LISTING_SORT.PRICE_LOW]: "l.price ASC NULLS LAST, l.id DESC",
  [LISTING_SORT.PRICE_HIGH]: "l.price DESC NULLS LAST, l.id DESC",
  [LISTING_SORT.AREA_LARGE]: "l.area_sqft DESC NULLS LAST, l.id DESC",
};

// Search. Only live listings are shown to buyers.
// filters: { q, type, district, minPrice, maxPrice, minBedrooms, minArea, minRoadWidth,
//            waterSupply, facing, parking, verifiedSeller }
// (read by readSearchFilters in shared/search-filters.js; unset filters are left out)
// sort: one of LISTING_SORT (checked by the controller)
export async function listListings({ page, sort = LISTING_SORT.NEWEST, q, ...filters }) {
  if (q) return listByWords({ page, sort, q, filters });
  const { where, params } = searchConditions(filters);

  const countResult = await query(
    `SELECT count(*)::int AS total FROM listings l WHERE ${where}`,
    params,
  );

  const offset = (page - 1) * LIMITS.PAGE_SIZE;
  const { rows } = await query(
    `SELECT ${SUMMARY_COLUMNS}
       FROM listings l
      WHERE ${where}
      ORDER BY ${ORDER_BY[sort]}
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, LIMITS.PAGE_SIZE, offset],
  );

  const { total } = countResult.rows[0];
  const found = { items: rows.map(toSummary), page, total };
  // Nothing of the chosen type: say where there is something, like a search with words does
  if (total === 0 && filters.type) {
    const otherTypes = await countOtherTypes(filters);
    if (otherTypes.length) found.understood = { corrected: [], loose: false, otherTypes };
  }
  if (total === 0) found.closest = await listClosest(filters);
  return found;
}

// Nothing was found: a few homes that come closest, so that nobody stands before an empty page.
// { items: ListingSummary[], related } related false = they have nothing in common with the search
async function listClosest(filters, wish = readWords("")) {
  const { rows } = await query(
    `SELECT ${CLOSEST_COLUMNS} FROM listings l WHERE l.status = $1 ORDER BY ${ORDER_BY[LISTING_SORT.NEWEST]}`,
    [LISTING_STATUS.LIVE],
  );
  const { rows: best, related } = closestHomes(rows, filters, wish);
  const ids = best.slice(0, LIMITS.CLOSEST).map(({ id }) => id);
  return { ...(await listingsByIds(ids)), related };
}

// The columns that words are looked for in (shared/search-words.js)
const WORD_COLUMNS =
  "l.id, l.title, l.address, l.district, l.description, l.type, l.bedrooms, l.price";

// Live homes that fit the filters, for looking through their words. The words are matched here and
// not in SQL, so that the search, the suggestions and saved searches understand the same.
async function candidates(filters, sort = LISTING_SORT.NEWEST) {
  const { where, params } = searchConditions(filters);
  const { rows } = await query(
    `SELECT ${WORD_COLUMNS} FROM listings l WHERE ${where} ORDER BY ${ORDER_BY[sort]}`,
    params,
  );
  return rows;
}

// The ids of the homes that fit the words, best first (or in the order that was asked for)
function pick(rows, score, sort) {
  const found = rows.map((row) => ({ id: row.id, score: score(row) })).filter((r) => r.score > 0);
  if (sort === LISTING_SORT.NEWEST) found.sort((a, b) => b.score - a.score);
  return found.map(({ id }) => id);
}

// How many homes of the other types fit: [{ type, total }], only those with homes
async function countOtherTypes({ type, ...others }, fits = () => true) {
  const elsewhere = (await candidates(others)).filter(fits);
  return Object.values(LISTING_TYPE)
    .filter((other) => other !== type)
    .map((other) => ({ type: other, total: elsewhere.filter((r) => r.type === other).length }))
    .filter(({ total }) => total > 0);
}

// A search with words. Nothing fits everything: the homes that come closest (loose: true). With a
// type chosen it also says how many homes of the other types fit (otherTypes).
async function listByWords({ page, sort, q, filters }) {
  const all = await candidates({});
  const wish = readWords(q, knownWords(all));
  // What was chosen in the bar counts more than a word like "rent"
  if (filters.type) wish.type = null;
  const rows = await candidates(filters, sort);
  let ids = pick(rows, (row) => scoreListing(row, wish), sort);
  let otherTypes = [];
  let loose = false;
  if (ids.length === 0) {
    if (filters.type) {
      otherTypes = await countOtherTypes(filters, (row) => scoreListing(row, wish) > 0);
    }
    // Only what is at least half as close as the best one: "house" alone would bring every house
    const best = Math.max(0, ...rows.map((row) => scoreLoosely(row, wish)));
    const close = (row) => {
      const score = scoreLoosely(row, wish);
      return score >= best / 2 ? score : 0;
    };
    ids = pick(rows, close, LISTING_SORT.NEWEST);
    loose = ids.length > 0;
  }

  const start = (page - 1) * LIMITS.PAGE_SIZE;
  const { rows: shown } = await query(
    `SELECT ${SUMMARY_COLUMNS}
       FROM listings l
      WHERE l.id = ANY($1::int[])
      ORDER BY array_position($1::int[], l.id)`,
    [ids.slice(start, start + LIMITS.PAGE_SIZE)],
  );
  return {
    items: shown.map(toSummary),
    page,
    total: ids.length,
    understood: { corrected: wish.corrected, loose, otherTypes },
    ...(ids.length === 0 && { closest: await listClosest(filters, wish) }),
  };
}

// While somebody types in the search box (shared/search-words.js)
export async function suggest(q) {
  return { items: suggestPlaces(await candidates({}), q) };
}

// These homes in this order, without those that are not live (any more)
export async function listingsByIds(ids) {
  const { rows } = await query(
    `SELECT ${SUMMARY_COLUMNS}
       FROM listings l
      WHERE l.id = ANY($1::int[]) AND l.status = $2
      ORDER BY array_position($1::int[], l.id)`,
    [ids, LISTING_STATUS.LIVE],
  );
  return { items: rows.map(toSummary) };
}

// Homes like this one: of the same type or in the same district, the same type first, then the
// district, then the closest price
export async function similarListings(id) {
  const { rows } = await query(
    `SELECT ${SUMMARY_COLUMNS}
       FROM listings l
       JOIN listings h ON h.id = $1
      WHERE l.status = $2 AND l.id <> h.id AND (l.type = h.type OR l.district = h.district)
      ORDER BY (l.type = h.type) DESC, (l.district = h.district) DESC,
               abs(ln(greatest(l.price, 1)::float) - ln(greatest(h.price, 1)::float)) NULLS LAST,
               l.id DESC
      LIMIT $3`,
    [id, LISTING_STATUS.LIVE, LIMITS.SIMILAR],
  );
  return { items: rows.map(toSummary) };
}

// How many live homes match these filters (the number on a saved search)
export async function countSearch({ q, ...filters }) {
  if (q) {
    const wish = readWords(q, knownWords(await candidates({})));
    if (filters.type) wish.type = null;
    return (await candidates(filters)).filter((row) => scoreListing(row, wish) > 0).length;
  }
  const { where, params } = searchConditions(filters);
  const { rows } = await query(
    `SELECT count(*)::int AS total FROM listings l WHERE ${where}`,
    params,
  );
  return rows[0].total;
}

// The WHERE text of a home search plus its parameters. Live listings only. Without the words (q):
// see listByWords. Keep in step with MATCHES_NEW_LISTING in saved-searches.service.js, which asks
// the same questions of one new listing for every saved search at once.
function searchConditions({
  type,
  district,
  minPrice,
  maxPrice,
  minBedrooms,
  minArea,
  minRoadWidth,
  waterSupply,
  facing,
  parking,
  verifiedSeller,
}) {
  // Build "WHERE ... AND ..." with $1, $2 parameters. User input never goes into the SQL text.
  const conditions = ["l.status = $1"];
  const params = [LISTING_STATUS.LIVE];
  const add = (sql, value) => {
    params.push(value);
    // every "?" in the snippet becomes the same $n
    conditions.push(sql.replace(/\?/g, `$${params.length}`));
  };

  if (type) add("l.type = ?", type);
  if (district) add("l.district = ?", district);
  if (minPrice !== undefined) add("l.price >= ?", minPrice);
  if (maxPrice !== undefined) add("l.price <= ?", maxPrice);
  // Homes that don't say (NULL) are left out by each of these
  if (minBedrooms !== undefined) add("l.bedrooms >= ?", minBedrooms);
  if (minArea !== undefined) add("l.area_sqft >= ?", minArea);
  if (minRoadWidth !== undefined) add("l.road_width_ft >= ?", minRoadWidth);
  if (waterSupply) add("? = ANY(l.water_supply)", waterSupply);
  if (facing) add("l.facing = ?", facing);
  if (parking === PARKING_FILTER.CAR || parking === PARKING_FILTER.BOTH) {
    conditions.push("l.car_parking > 0");
  }
  if (parking === PARKING_FILTER.BIKE || parking === PARKING_FILTER.BOTH) {
    conditions.push("l.bike_parking > 0");
  }
  if (verifiedSeller) {
    conditions.push(
      "EXISTS (SELECT 1 FROM users su WHERE su.id = l.seller_id AND su.seller_verified_at IS NOT NULL)",
    );
  }

  return { where: conditions.join(" AND "), params };
}

// When a home leaves the search if its seller does not answer: NULL while nobody is asking.
// The reminders decide too, because they come at least MIN_DAYS_BETWEEN apart.
const HIDES_AT = `
  CASE WHEN l.status = '${LISTING_STATUS.LIVE}' AND NOT l.is_sample
        AND l.last_confirmed_at <= now() - make_interval(days => ${STILL_AVAILABLE.FIRST_REMINDER_DAYS})
  THEN GREATEST(
    l.last_confirmed_at + make_interval(days => ${STILL_AVAILABLE.HIDE_DAYS}),
    (SELECT max(r.created_at + make_interval(
              days => ${STILL_AVAILABLE.MIN_DAYS_BETWEEN} * CASE r.stage WHEN 'first' THEN 2 ELSE 1 END))
       FROM availability_reminders r
      WHERE r.listing_id = l.id AND r.confirmed_at = l.last_confirmed_at)
  ) END`;

// The seller's own listings in every status, newest first, with what the
// "My listings" page needs: photo count, the latest scan request and open bookings.
export async function listMyListings(sellerId) {
  const { rows } = await query(
    `SELECT ${SUMMARY_COLUMNS}, l.status, l.created_at, l.last_confirmed_at, l.is_sample,
            ${HIDES_AT} AS hides_at,
            (SELECT count(*)::int FROM listing_images li WHERE li.listing_id = l.id) AS images_count,
            (SELECT s.status FROM scan_requests s WHERE s.listing_id = l.id
              ORDER BY s.created_at DESC, s.id DESC LIMIT 1) AS scan_status,
            (SELECT count(*)::int FROM bookings b
              WHERE b.listing_id = l.id AND b.status = 'requested') AS pending_bookings,
            (SELECT count(*)::int FROM saved_listings sv WHERE sv.listing_id = l.id) AS saves
       FROM listings l
      WHERE l.seller_id = $1
      ORDER BY l.created_at DESC, l.id DESC`,
    [sellerId],
  );
  return {
    items: rows.map((row) => ({
      ...toSummary(row),
      status: row.status,
      createdAt: row.created_at,
      imagesCount: row.images_count,
      scanStatus: row.scan_status,
      pendingBookings: row.pending_bookings,
      saves: row.saves,
      lastConfirmedAt: lastConfirmed(row),
      hidesAt: row.hides_at,
    })),
  };
}

// One full listing, or null if it doesn't exist
async function findListing(id) {
  const { rows } = await query(
    `SELECT ${DETAIL_COLUMNS}
       FROM listings l
       JOIN users u ON u.id = l.seller_id
      WHERE l.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function getListing(id) {
  const row = await findListing(id);
  if (!row) throw httpError(404, "Listing not found");
  return { listing: toListing(row) };
}

// GET /api/listings/:id. Live listings are public. So are homes that left the search because nobody
// confirmed them, or because the seller paused or closed them: links to them were already shared,
// and the page says what is the matter. Drafts, listings waiting for their scan and listings an
// admin hid are only shown to their seller and to admins; everyone else gets the same 404 as a
// missing listing, so nobody can tell an unpublished listing exists.
// viewer: { id, role } from the token, or null when not logged in.
export async function getVisibleListing(id, viewer) {
  const row = await findListing(id);
  const canSee =
    row &&
    (MARKET_STATUSES.includes(row.status) ||
      viewer?.id === row.seller_id ||
      viewer?.role === ROLES.ADMIN);
  if (!canSee) throw httpError(404, "Listing not found");
  return { listing: toListing(row) };
}

// Compare up to LIMITS.MAX_COMPARE live listings, returned in the order they were asked for.
export async function compareListings(ids) {
  const { rows } = await query(
    `SELECT ${DETAIL_COLUMNS}
       FROM listings l
       JOIN users u ON u.id = l.seller_id
      WHERE l.id = ANY($1::int[]) AND l.status = $2`,
    [ids, LISTING_STATUS.LIVE],
  );
  const byId = new Map(rows.map((row) => [row.id, row]));
  const items = ids.filter((id) => byId.has(id)).map((id) => toListing(byId.get(id)));
  return { items };
}

// Maps API field names (camelCase) to database columns (snake_case).
// Only these fields can be set by a seller. status, tour_url and seller_id cannot.
const EDITABLE_COLUMNS = {
  title: "title",
  description: "description",
  type: "type",
  price: "price",
  district: "district",
  address: "address",
  lat: "lat",
  lng: "lng",
  bedrooms: "bedrooms",
  bathrooms: "bathrooms",
  areaSqft: "area_sqft",
  floors: "floors",
  roadWidthFt: "road_width_ft",
  roadType: "road_type",
  waterSupply: "water_supply",
  facing: "facing",
  yearBuiltBs: "year_built_bs",
  carParking: "car_parking",
  bikeParking: "bike_parking",
  landAreaSqft: "land_area_sqft",
  furnishing: "furnishing",
  amenities: "amenities",
  northOffsetDegrees: "north_offset_degrees",
};

// sellerId always comes from the logged in user (req.user.id), never from the request body.
export async function createListing(sellerId, fields) {
  const keys = Object.keys(EDITABLE_COLUMNS).filter((key) => fields[key] !== undefined);
  const columns = ["seller_id", "status", ...keys.map((key) => EDITABLE_COLUMNS[key])];
  const values = [sellerId, LISTING_STATUS.DRAFT, ...keys.map((key) => fields[key])];
  const placeholders = values.map((_, i) => `$${i + 1}`).join(", ");

  const { rows } = await query(
    `INSERT INTO listings (${columns.join(", ")}) VALUES (${placeholders}) RETURNING id`,
    values,
  );
  return getListing(rows[0].id);
}

// Only the seller who owns the listing may edit it.
export async function updateListing(listingId, sellerId, fields) {
  await assertOwner(listingId, sellerId);

  const keys = Object.keys(EDITABLE_COLUMNS).filter((key) => fields[key] !== undefined);
  if (keys.length > 0) {
    const sets = keys.map((key, i) => `${EDITABLE_COLUMNS[key]} = $${i + 1}`);
    // From now on the facts are the seller's own, not the invented ones of a sample listing
    if (keys.some((key) => PROPERTY_FACT_KEYS.includes(key))) sets.push("sample_facts = false");
    const values = keys.map((key) => fields[key]);
    await query(`UPDATE listings SET ${sets.join(", ")} WHERE id = $${values.length + 1}`, [
      ...values,
      listingId,
    ]);
  }
  return getListing(listingId);
}

// 404 if the listing doesn't exist, 403 if it belongs to someone else.
// Also used by the photo upload (Task 6).
export async function assertOwner(listingId, sellerId) {
  const { rows } = await query("SELECT seller_id FROM listings WHERE id = $1", [listingId]);
  if (rows.length === 0) throw httpError(404, "Listing not found");
  if (rows[0].seller_id !== sellerId) throw httpError(403, "You can only edit your own listings");
}

// Saves uploaded photos to listing_images after the ones already there.
// The first photo ever uploaded gets position 0, so it becomes the cover.
// files: [{ url }] in upload order. Returns { images: string[] } (all URLs, cover first).
export async function addImages(listingId, files) {
  const { rows } = await query(
    "SELECT COALESCE(MAX(position), -1) + 1 AS next FROM listing_images WHERE listing_id = $1",
    [listingId],
  );
  const start = rows[0].next;

  const values = [];
  const params = [];
  files.forEach((file, i) => {
    params.push(listingId, file.url, start + i);
    const n = params.length;
    values.push(`($${n - 2}, $${n - 1}, $${n})`);
  });
  await query(
    `INSERT INTO listing_images (listing_id, url, position) VALUES ${values.join(", ")}`,
    params,
  );

  const all = await query(
    "SELECT url FROM listing_images WHERE listing_id = $1 ORDER BY position, id",
    [listingId],
  );
  return { images: all.rows.map((row) => row.url) };
}
