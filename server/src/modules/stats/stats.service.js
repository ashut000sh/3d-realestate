// STATS service: counting listing views, the numbers everyone sees on a listing page ("interest")
// and the seller's own numbers for each listing.
// Owns the listing_views table. Reads (never writes) listings, saved_listings, bookings and
// conversations.
import {
  BOOKING_STATUS,
  INTEREST,
  LISTING_STATUS,
  MARKET_STATUSES,
  ROLES,
  STATS,
  VIEW_KIND,
} from "@realestate/shared";
import { query, transaction } from "../../config/db.js";
import { httpError } from "../../middleware/errorHandler.js";

// The day of a moment, in Nepal, and today. (Constants, not user input.)
const dayOf = (moment) => `(${moment} AT TIME ZONE '${STATS.TIME_ZONE}')::date`;
const TODAY = dayOf("now()");
// Within the last STATS.WINDOW_DAYS days, today included
const inWindow = (moment) => `${dayOf(moment)} > ${TODAY} - ${STATS.WINDOW_DAYS}`;

// What counts as a view: one row for each person, listing, kind and day.
// Someone who looked first and logged in later (same session key) is one person.
// The owner and admins are left out here too, so that views stored under older rules don't count.
const COUNTED_VIEWS = `
  SELECT DISTINCT v.listing_id, v.kind, ${dayOf("v.created_at")} AS day,
         COALESCE('user ' || u.id, 'session ' || v.session_key) AS person
    FROM listing_views v
    JOIN listings l ON l.id = v.listing_id
    LEFT JOIN LATERAL (
      SELECT min(o.viewer_id) AS viewer_id FROM listing_views o
       WHERE v.viewer_id IS NULL AND o.listing_id = v.listing_id
         AND o.session_key = v.session_key
    ) later ON true
    LEFT JOIN users u ON u.id = COALESCE(v.viewer_id, later.viewer_id)
   WHERE u.id IS DISTINCT FROM l.seller_id AND u.role IS DISTINCT FROM '${ROLES.ADMIN}'`;

// Records a view, once per person, listing, kind and day.
// viewer: { id, role } or null. sessionKey: the browser's random key; may be null when logged in.
// Returns { counted: boolean }. The owner, admins, and homes that are not live are never counted.
export async function recordView(listingId, kind, viewer, sessionKey) {
  const { rows } = await query("SELECT seller_id, status FROM listings WHERE id = $1", [listingId]);
  const listing = rows[0];
  if (!MARKET_STATUSES.includes(listing?.status)) throw httpError(404, "Listing not found");
  if (listing.status !== LISTING_STATUS.LIVE) return { counted: false };
  if (viewer && (viewer.id === listing.seller_id || viewer.role === ROLES.ADMIN)) {
    return { counted: false };
  }

  return transaction(async (client) => {
    // Two requests at the same moment (a double click, React StrictMode) wait for each other
    // here, so the second one sees the first one's row and isn't counted.
    await client.query("SELECT pg_advisory_xact_lock($1::int, hashtext($2))", [
      listingId,
      `${kind}|${viewer ? `user:${viewer.id}` : `session:${sessionKey}`}`,
    ]);
    // Logged in: seen today by this user, or by this browser before the login.
    // Not logged in: seen today by this browser.
    const inserted = await client.query(
      `INSERT INTO listing_views (listing_id, viewer_id, kind, session_key)
       SELECT $1, $2::int, $3, $4::text
        WHERE NOT EXISTS (
          SELECT 1 FROM listing_views
           WHERE listing_id = $1 AND kind = $3 AND ${dayOf("created_at")} = ${TODAY}
             AND (viewer_id = $2 OR (session_key = $4 AND ($2::int IS NULL OR viewer_id IS NULL)))
        )`,
      [listingId, viewer?.id ?? null, kind, sessionKey],
    );
    return { counted: inserted.rowCount === 1 };
  });
}

// The numbers on the public listing page: { views, saves, visits }. Totals only, never who.
// A number under INTEREST.MIN_SHOWN becomes null here, so it never leaves the server.
//   views: different people who opened the page or the tour in the last VIEW_DAYS days
//   saves: people who have it saved now
//   visits: visits (or stays) people asked for in the last VISIT_DAYS days; one a day counts
export async function getInterest(listingId) {
  const { rows } = await query(
    `SELECT
       (SELECT count(DISTINCT person)::int FROM (${COUNTED_VIEWS} AND l.id = $1) seen
         WHERE day > ${TODAY} - ${INTEREST.VIEW_DAYS}) AS views,
       (SELECT count(*)::int
          FROM saved_listings s JOIN users u ON u.id = s.user_id JOIN listings l ON l.id = s.listing_id
         WHERE l.id = $1 AND u.id <> l.seller_id AND u.role <> '${ROLES.ADMIN}') AS saves,
       (SELECT count(DISTINCT (b.user_id, ${dayOf("b.created_at")}))::int
          FROM bookings b JOIN users u ON u.id = b.user_id
         WHERE b.listing_id = $1 AND u.role <> '${ROLES.ADMIN}'
           AND b.status <> '${BOOKING_STATUS.CANCELLED}'
           AND ${dayOf("b.created_at")} > ${TODAY} - ${INTEREST.VISIT_DAYS}) AS visits`,
    [listingId],
  );
  const shown = (count) => (count >= INTEREST.MIN_SHOWN ? count : null);
  const { views, saves, visits } = rows[0];
  return { views: shown(views), saves: shown(saves), visits: shown(visits) };
}

const emptyBookings = () =>
  Object.fromEntries(Object.values(BOOKING_STATUS).map((status) => [status, 0]));
const emptyNumbers = () => ({
  pageViews: 0,
  tourOpens: 0,
  saves: 0,
  chats: 0,
  bookings: emptyBookings(),
});

// Per listing of this seller: numbers for the last STATS.WINDOW_DAYS days and all time, plus what
// happened on each day of the window (oldest day first), for the charts.
export async function getSellerStats(sellerId) {
  // Rows of one table for this seller's listings: how many of each, all time and in the window
  const count = (from, moment, group = "") =>
    query(
      `SELECT x.listing_id, ${group ? `${group},` : ""} count(*)::int AS total,
              count(*) FILTER (WHERE ${inWindow(moment)})::int AS recent
         FROM ${from} x JOIN listings l ON l.id = x.listing_id
        WHERE l.seller_id = $1
        GROUP BY x.listing_id${group ? `, ${group}` : ""}`,
      [sellerId],
    );
  const [listings, days, views, saves, bookings, chats, daily] = await Promise.all([
    query(
      `SELECT id, title, status, tour_url IS NOT NULL AS has_tour
         FROM listings WHERE seller_id = $1 ORDER BY created_at DESC, id DESC`,
      [sellerId],
    ),
    query(
      `SELECT to_char(${TODAY} - n, 'YYYY-MM-DD') AS day
         FROM generate_series(${STATS.WINDOW_DAYS - 1}, 0, -1) AS n`,
    ),
    query(
      `SELECT listing_id, kind, count(*)::int AS total,
              count(*) FILTER (WHERE day > ${TODAY} - ${STATS.WINDOW_DAYS})::int AS recent
         FROM (${COUNTED_VIEWS} AND l.seller_id = $1) counted
        GROUP BY listing_id, kind`,
      [sellerId],
    ),
    count("saved_listings", "x.created_at"),
    count("bookings", "x.created_at", "x.status"),
    count("conversations", "x.created_at"),
    query(
      `SELECT listing_id, measure, to_char(day, 'YYYY-MM-DD') AS day, count(*)::int AS count
         FROM (
           SELECT listing_id, day,
                  CASE kind WHEN '${VIEW_KIND.TOUR}' THEN 'tourOpens' ELSE 'pageViews' END AS measure
             FROM (${COUNTED_VIEWS} AND l.seller_id = $1) counted
           UNION ALL
           SELECT s.listing_id, ${dayOf("s.created_at")}, 'saves'
             FROM saved_listings s JOIN listings l ON l.id = s.listing_id WHERE l.seller_id = $1
           UNION ALL
           SELECT b.listing_id, ${dayOf("b.created_at")}, 'bookings'
             FROM bookings b JOIN listings l ON l.id = b.listing_id WHERE l.seller_id = $1
         ) events
        WHERE day > ${TODAY} - ${STATS.WINDOW_DAYS}
        GROUP BY listing_id, measure, day`,
      [sellerId],
    ),
  ]);

  const dayList = days.rows.map((row) => row.day);
  const dayIndex = new Map(dayList.map((day, i) => [day, i]));
  const noDays = () => dayList.map(() => 0);

  const byId = new Map(
    listings.rows.map((l) => [
      l.id,
      {
        listingId: l.id,
        title: l.title,
        status: l.status,
        hasTour: l.has_tour,
        last30Days: emptyNumbers(),
        allTime: emptyNumbers(),
        daily: { pageViews: noDays(), tourOpens: noDays(), saves: noDays(), bookings: noDays() },
      },
    ]),
  );
  const add = (listingId, field, row, status) => {
    const item = byId.get(listingId);
    if (!item) return;
    for (const [bucket, value] of [
      [item.last30Days, row.recent],
      [item.allTime, row.total],
    ]) {
      if (status) bucket.bookings[status] = (bucket.bookings[status] ?? 0) + value;
      else bucket[field] += value;
    }
  };

  views.rows.forEach((r) =>
    add(r.listing_id, r.kind === VIEW_KIND.TOUR ? "tourOpens" : "pageViews", r),
  );
  saves.rows.forEach((r) => add(r.listing_id, "saves", r));
  chats.rows.forEach((r) => add(r.listing_id, "chats", r));
  bookings.rows.forEach((r) => add(r.listing_id, null, r, r.status));
  daily.rows.forEach((r) => {
    const numbers = byId.get(r.listing_id)?.daily[r.measure];
    if (numbers) numbers[dayIndex.get(r.day)] = r.count;
  });

  return { windowDays: STATS.WINDOW_DAYS, days: dayList, items: [...byId.values()] };
}
