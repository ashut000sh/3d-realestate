// SAVED SEARCHES service: a user keeps a set of Search filters, sees how many homes match now,
// and gets a notification (bell + email) when a NEW home goes live that matches.
import {
  LISTING_STATUS,
  PARKING_FILTER,
  SAVED_SEARCHES,
  knownWords,
  readWords,
  scoreListing,
} from "@realestate/shared";
import { query } from "../../config/db.js";
import { httpError } from "../../middleware/errorHandler.js";
import { countSearch } from "../listings/listings.service.js";
import * as notifications from "../notifications/notifications.service.js";

const COLUMNS = "id, name, filters, alerts, created_at";

function toSavedSearch(row, matches) {
  return {
    id: row.id,
    name: row.name,
    filters: row.filters,
    alerts: row.alerts,
    matches, // live homes that match right now
    createdAt: row.created_at,
  };
}

// Newest first, each with how many live homes match today
export async function listSavedSearches(userId) {
  const { rows } = await query(
    `SELECT ${COLUMNS} FROM saved_searches WHERE user_id = $1 ORDER BY created_at DESC, id DESC`,
    [userId],
  );
  const counts = await Promise.all(rows.map((row) => countSearch(row.filters)));
  return { items: rows.map((row, i) => toSavedSearch(row, counts[i])) };
}

// filters: already checked by readSearchFilters (only the filters that are set)
export async function createSavedSearch(userId, { name, filters, alerts }) {
  const { rows: countRows } = await query(
    "SELECT count(*)::int AS n FROM saved_searches WHERE user_id = $1",
    [userId],
  );
  if (countRows[0].n >= SAVED_SEARCHES.MAX_PER_USER) {
    throw httpError(
      400,
      `You can keep up to ${SAVED_SEARCHES.MAX_PER_USER} saved searches. Delete one to save this one`,
    );
  }

  try {
    const { rows } = await query(
      `INSERT INTO saved_searches (user_id, name, filters, alerts)
       VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
      [userId, name, JSON.stringify(filters), alerts],
    );
    return { savedSearch: toSavedSearch(rows[0], await countSearch(rows[0].filters)) };
  } catch (err) {
    // saved_searches_user_filters_idx: the same filters are already saved
    if (err.code === "23505") throw httpError(409, "You already saved this search");
    throw err;
  }
}

// changes: { name?, alerts? }
export async function updateSavedSearch(userId, id, { name, alerts }) {
  const { rows } = await query(
    `UPDATE saved_searches
        SET name = COALESCE($3, name), alerts = COALESCE($4, alerts)
      WHERE id = $1 AND user_id = $2
      RETURNING ${COLUMNS}`,
    [id, userId, name ?? null, alerts ?? null],
  );
  if (!rows[0]) throw httpError(404, "Saved search not found");
  return { savedSearch: toSavedSearch(rows[0], await countSearch(rows[0].filters)) };
}

export async function deleteSavedSearch(userId, id) {
  const { rowCount } = await query("DELETE FROM saved_searches WHERE id = $1 AND user_id = $2", [
    id,
    userId,
  ]);
  if (rowCount === 0) throw httpError(404, "Saved search not found");
  return { id };
}

// ---- Alerts -------------------------------------------------------------------------------

// Does the new listing l match saved search s? The same questions as searchConditions in
// listings.service.js asks, but read from the stored JSON so every search is checked at once.
// (Unset filters are not stored, so "->> IS NULL" means "any".)
// The words (q) are matched afterwards, with the same code as the search itself.
const MATCHES_NEW_LISTING = `
      (s.filters->>'type' IS NULL OR l.type = s.filters->>'type')
  AND (s.filters->>'district' IS NULL OR l.district = s.filters->>'district')
  AND (s.filters->>'minPrice' IS NULL OR l.price >= (s.filters->>'minPrice')::numeric)
  AND (s.filters->>'maxPrice' IS NULL OR l.price <= (s.filters->>'maxPrice')::numeric)
  AND (s.filters->>'minBedrooms' IS NULL OR l.bedrooms >= (s.filters->>'minBedrooms')::numeric)
  AND (s.filters->>'minArea' IS NULL OR l.area_sqft >= (s.filters->>'minArea')::numeric)
  AND (s.filters->>'minRoadWidth' IS NULL
        OR l.road_width_ft >= (s.filters->>'minRoadWidth')::numeric)
  AND (s.filters->>'waterSupply' IS NULL OR s.filters->>'waterSupply' = ANY(l.water_supply))
  AND (s.filters->>'facing' IS NULL OR l.facing = s.filters->>'facing')
  AND (s.filters->>'parking' IS NULL
        OR ((s.filters->>'parking' = '${PARKING_FILTER.BIKE}' OR l.car_parking > 0)
            AND (s.filters->>'parking' = '${PARKING_FILTER.CAR}' OR l.bike_parking > 0)))
  AND (s.filters->>'verifiedSeller' IS NULL OR EXISTS
        (SELECT 1 FROM users su WHERE su.id = l.seller_id AND su.seller_verified_at IS NOT NULL))`;

function fitsWords({ q, wanted_type: wantedType, ...listing }) {
  if (!q) return true;
  const wish = readWords(q, knownWords([listing]));
  if (wantedType) wish.type = null; // as in the search: the chosen type counts more than a word
  return scoreListing(listing, wish) > 0;
}

// A listing just went live: tell everyone with a matching saved search (alerts on).
// One notification per person per listing, ever (saved_search_alerts), never to its own seller.
// Never throws: a failed alert must not fail publishing the tour.
export async function alertNewListing(listingId) {
  try {
    const { rows: searches } = await query(
      `SELECT s.user_id, s.name AS search_name, s.filters->>'q' AS q, s.filters->>'type' AS wanted_type,
              l.title, l.address, l.district, l.description, l.type, l.bedrooms, l.price
         FROM saved_searches s
         JOIN listings l ON l.id = $1 AND l.status = $2
        WHERE s.alerts AND s.user_id <> l.seller_id AND ${MATCHES_NEW_LISTING}
        ORDER BY s.user_id, s.id`,
      [listingId, LISTING_STATUS.LIVE],
    );
    // One search for each person: the first that matches
    const matches = new Map();
    for (const row of searches) {
      if (!matches.has(row.user_id) && fitsWords(row)) matches.set(row.user_id, row);
    }
    if (matches.size === 0) return 0;
    const { rows: fresh } = await query(
      `INSERT INTO saved_search_alerts (user_id, listing_id)
       SELECT unnest($1::int[]), $2
       ON CONFLICT DO NOTHING
       RETURNING user_id`,
      [[...matches.keys()], listingId],
    );
    const rows = fresh.map(({ user_id: userId }) => matches.get(userId));
    for (const row of rows) {
      await notifications.onSavedSearchMatch(row.user_id, row.search_name, {
        id: listingId,
        title: row.title,
        type: row.type,
        price: row.price,
        district: row.district,
      });
    }
    return rows.length;
  } catch (err) {
    console.error("saved search alerts failed:", err);
    return 0;
  }
}
