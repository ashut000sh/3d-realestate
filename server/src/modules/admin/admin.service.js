// ADMIN service: all database queries for this module live here.
// Read-only, except the "verified seller" badge (setSellerVerified).
// Admin CHANGES to scan requests go through the scans module.
import {
  ADMIN_LISTING_FILTER,
  BOOKING_STATUS,
  DISTRICTS,
  LISTING_STATUS,
  LISTING_TYPE,
  ROLES,
  SCAN_STATUS,
  STILL_AVAILABLE,
} from "@realestate/shared";
import { query } from "../../config/db.js";
import { httpError } from "../../middleware/errorHandler.js";
import * as notifications from "../notifications/notifications.service.js";

// Numbers for the four cards at the top of the admin dashboard
export async function getStats() {
  const { rows } = await query(
    `SELECT
       (SELECT count(*)::int FROM listings) AS listings,
       (SELECT count(*)::int FROM users) AS users,
       (SELECT count(*)::int FROM scan_requests WHERE status = $1) AS pending_scans,
       (SELECT count(*)::int FROM bookings WHERE created_at >= now() - interval '7 days')
         AS bookings_this_week`,
    [SCAN_STATUS.PENDING],
  );
  const row = rows[0];
  return {
    listings: row.listings,
    users: row.users,
    pendingScans: row.pending_scans,
    bookingsThisWeek: row.bookings_this_week,
  };
}

// Every scan request (or only one status). Oldest first, so the team works through them in order.
// Same fields as ScanRequest, plus sellerFullName for the dashboard's "seller" column.
export async function listScanQueue(status) {
  const { rows } = await query(
    `SELECT s.id, s.listing_id, l.title AS listing_title, s.seller_id, u.full_name AS seller_full_name,
            to_char(s.preferred_date, 'YYYY-MM-DD') AS preferred_date,
            s.scheduled_for, s.notes, s.status, s.created_at
       FROM scan_requests s
       JOIN listings l ON l.id = s.listing_id
       JOIN users u ON u.id = s.seller_id
      WHERE ($1::text IS NULL OR s.status = $1)
      ORDER BY s.created_at, s.id`,
    [status ?? null],
  );
  return {
    items: rows.map((row) => ({
      id: row.id,
      listingId: row.listing_id,
      listingTitle: row.listing_title,
      sellerId: row.seller_id,
      sellerFullName: row.seller_full_name,
      preferredDate: row.preferred_date,
      scheduledFor: row.scheduled_for,
      notes: row.notes,
      status: row.status,
      createdAt: row.created_at,
    })),
  };
}

// Which listings each tab of "Listings" shows. (Constants, not user input.)
const LISTING_FILTERS = {
  // Hidden because nobody confirmed them, or asked about now
  [ADMIN_LISTING_FILTER.UNCONFIRMED]: `(l.status = '${LISTING_STATUS.UNCONFIRMED}' OR
    (l.status = '${LISTING_STATUS.LIVE}' AND NOT l.is_sample AND
     l.last_confirmed_at <= now() - make_interval(days => ${STILL_AVAILABLE.FIRST_REMINDER_DAYS})))`,
  [ADMIN_LISTING_FILTER.OFF_MARKET]: `l.status IN ('${LISTING_STATUS.PAUSED}', '${LISTING_STATUS.CLOSED}')`,
  [ADMIN_LISTING_FILTER.ALL]: "true",
};

// Listings with their seller and when they were last confirmed, longest ago first.
// Listings nobody asks about (samples, not published yet) come last, without a date.
export async function listListings(filter) {
  const { rows } = await query(
    `SELECT l.id, l.title, l.type, l.status, l.district, l.is_sample, u.full_name AS seller_full_name,
            u.email AS seller_email, u.phone AS seller_phone,
            CASE WHEN l.is_sample OR l.status IN ('${LISTING_STATUS.DRAFT}', '${LISTING_STATUS.AWAITING_SCAN}')
                 THEN NULL ELSE l.last_confirmed_at END AS confirmed_at,
            (SELECT max(r.created_at) FROM availability_reminders r
              WHERE r.listing_id = l.id AND r.confirmed_at = l.last_confirmed_at) AS reminded_at
       FROM listings l
       JOIN users u ON u.id = l.seller_id
      WHERE ${LISTING_FILTERS[filter]}
      ORDER BY confirmed_at NULLS LAST, l.id DESC
      LIMIT 200`,
  );
  return {
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      type: row.type,
      status: row.status,
      district: row.district,
      isSample: row.is_sample,
      sellerFullName: row.seller_full_name,
      sellerEmail: row.seller_email,
      sellerPhone: row.seller_phone,
      lastConfirmedAt: row.confirmed_at,
      lastReminderAt: row.reminded_at,
    })),
  };
}

// Every user (or only one role), newest first. password_hash is never selected.
export async function listUsers(role) {
  const { rows } = await query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_verified, u.created_at,
            u.seller_verified_at, v.full_name AS seller_verified_by_name
       FROM users u
       LEFT JOIN users v ON v.id = u.seller_verified_by
      WHERE ($1::text IS NULL OR u.role = $1)
      ORDER BY u.created_at DESC, u.id DESC`,
    [role ?? null],
  );
  return {
    items: rows.map((row) => ({
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      phone: row.phone,
      role: row.role,
      isVerified: row.is_verified,
      createdAt: row.created_at,
      sellerVerifiedAt: row.seller_verified_at,
      sellerVerifiedBy: row.seller_verified_by_name ?? null,
    })),
  };
}

// "Verified seller" badge on (verified = true) or off. Only users with role seller.
// Stores who did it and when; verifying again keeps the first date.
export async function setSellerVerified(userId, adminId, verified) {
  const { rows } = await query("SELECT role, seller_verified_at FROM users WHERE id = $1", [
    userId,
  ]);
  if (rows.length === 0) throw httpError(404, "User not found");
  if (rows[0].role !== ROLES.SELLER) throw httpError(400, "Only sellers can be verified");

  const updated = await query(
    verified
      ? `UPDATE users
            SET seller_verified_at = COALESCE(seller_verified_at, now()),
                seller_verified_by = COALESCE(seller_verified_by, $2)
          WHERE id = $1
          RETURNING id, seller_verified_at`
      : `UPDATE users SET seller_verified_at = NULL, seller_verified_by = NULL
          WHERE id = $1
          RETURNING id, seller_verified_at`,
    verified ? [userId, adminId] : [userId],
  );
  const row = updated.rows[0];
  // Only when the badge is newly given (verifying again keeps the first date, see above)
  if (verified && !rows[0].seller_verified_at) await notifications.onSellerVerified(userId);
  return {
    userId: row.id,
    sellerVerified: row.seller_verified_at !== null,
    sellerVerifiedAt: row.seller_verified_at,
  };
}

const WEEKS = 8;
const TOP = 5;

// Everything the dashboard charts need, in one round trip. Read-only.
export async function getInsights() {
  const [byDistrict, byType, byStatus, weekly, funnel, bookingsByStatus, top, totals] =
    await Promise.all([
      // Every district appears, even with 0 listings, so the chart keeps its shape
      query(
        `SELECT d.district,
                count(l.id)::int AS total,
                count(l.id) FILTER (WHERE l.status = $2)::int AS live
           FROM unnest($1::text[]) AS d(district)
           LEFT JOIN listings l ON l.district = d.district
          GROUP BY d.district
          ORDER BY total DESC, d.district`,
        [DISTRICTS, LISTING_STATUS.LIVE],
      ),
      query(
        `SELECT t.type, count(l.id)::int AS count,
                COALESCE(round(avg(l.price) FILTER (WHERE l.status = $2)), 0)::float AS avg_price
           FROM unnest($1::text[]) AS t(type)
           LEFT JOIN listings l ON l.type = t.type
          GROUP BY t.type`,
        [Object.values(LISTING_TYPE), LISTING_STATUS.LIVE],
      ),
      query(
        `SELECT s.status, count(l.id)::int AS count
           FROM unnest($1::text[]) AS s(status)
           LEFT JOIN listings l ON l.status = s.status
          GROUP BY s.status`,
        [Object.values(LISTING_STATUS)],
      ),
      // One row per week for the last WEEKS weeks (Monday start), oldest first, 0 when quiet
      query(
        `SELECT to_char(w.week, 'YYYY-MM-DD') AS week_start,
                (SELECT count(*)::int FROM users u
                  WHERE u.created_at >= w.week AND u.created_at < w.week + interval '7 days') AS signups,
                (SELECT count(*)::int FROM bookings b
                  WHERE b.created_at >= w.week AND b.created_at < w.week + interval '7 days') AS bookings,
                (SELECT count(*)::int FROM listings l
                  WHERE l.created_at >= w.week AND l.created_at < w.week + interval '7 days') AS listings
           FROM generate_series(
                  date_trunc('week', now()) - make_interval(weeks => $1 - 1),
                  date_trunc('week', now()),
                  interval '7 days') AS w(week)
          ORDER BY w.week`,
        [WEEKS],
      ),
      query(
        `SELECT s.status, count(r.id)::int AS count
           FROM unnest($1::text[]) WITH ORDINALITY AS s(status, n)
           LEFT JOIN scan_requests r ON r.status = s.status
          GROUP BY s.status, s.n
          ORDER BY s.n`,
        [Object.values(SCAN_STATUS)],
      ),
      query(
        `SELECT s.status, count(b.id)::int AS count
           FROM unnest($1::text[]) AS s(status)
           LEFT JOIN bookings b ON b.status = s.status
          GROUP BY s.status`,
        [Object.values(BOOKING_STATUS)],
      ),
      // Most wanted live listings: saves + bookings + chats.
      // (Wrapped, because Postgres can't ORDER BY a sum of column aliases.)
      query(
        `SELECT * FROM (
           SELECT l.id, l.title, l.district, l.type,
                  (SELECT count(*)::int FROM saved_listings sv WHERE sv.listing_id = l.id) AS saves,
                  (SELECT count(*)::int FROM bookings b WHERE b.listing_id = l.id) AS bookings,
                  (SELECT count(*)::int FROM conversations c WHERE c.listing_id = l.id) AS chats
             FROM listings l
            WHERE l.status = $1
         ) ranked
         ORDER BY saves + bookings + chats DESC, id DESC
         LIMIT $2`,
        [LISTING_STATUS.LIVE, TOP],
      ),
      query(
        `SELECT
           (SELECT count(*)::int FROM listings WHERE tour_url IS NOT NULL) AS with_tour,
           (SELECT count(*)::int FROM users WHERE NOT is_verified) AS unverified,
           (SELECT count(*)::int FROM messages WHERE created_at >= now() - interval '7 days')
             AS messages_this_week,
           (SELECT count(*)::int FROM saved_listings) AS saves`,
      ),
    ]);

  const t = totals.rows[0];
  return {
    listingsByDistrict: byDistrict.rows,
    listingsByType: byType.rows.map((r) => ({
      type: r.type,
      count: r.count,
      avgPrice: r.avg_price,
    })),
    listingsByStatus: byStatus.rows,
    weekly: weekly.rows.map((r) => ({
      weekStart: r.week_start,
      signups: r.signups,
      bookings: r.bookings,
      listings: r.listings,
    })),
    scanFunnel: funnel.rows,
    bookingsByStatus: bookingsByStatus.rows,
    topListings: top.rows,
    totals: {
      withTour: t.with_tour,
      unverifiedUsers: t.unverified,
      messagesThisWeek: t.messages_this_week,
      saves: t.saves,
    },
  };
}

// Every booking on the platform (or one status), newest first, with listing, booker and seller.
export async function listAllBookings(status) {
  const { rows } = await query(
    `SELECT b.id, b.listing_id, b.user_id, b.kind, b.viewing_time,
            to_char(b.date, 'YYYY-MM-DD') AS date,
            to_char(b.check_out, 'YYYY-MM-DD') AS check_out,
            b.message, b.status, b.created_at, b.total_price, b.payment_status, b.paid_at,
            l.title AS listing_title, l.type AS listing_type, l.district AS listing_district,
            u.full_name AS user_full_name, s.full_name AS seller_full_name
       FROM bookings b
       JOIN listings l ON l.id = b.listing_id
       JOIN users u ON u.id = b.user_id
       JOIN users s ON s.id = l.seller_id
      WHERE ($1::text IS NULL OR b.status = $1)
      ORDER BY b.created_at DESC, b.id DESC
      LIMIT 200`,
    [status ?? null],
  );
  return {
    items: rows.map((row) => ({
      id: row.id,
      listingId: row.listing_id,
      userId: row.user_id,
      kind: row.kind,
      date: row.date,
      viewingTime: row.viewing_time,
      checkOut: row.check_out,
      message: row.message,
      status: row.status,
      createdAt: row.created_at,
      totalPrice: row.total_price === null ? null : Number(row.total_price),
      paymentStatus: row.payment_status,
      paidAt: row.paid_at,
      listing: {
        id: row.listing_id,
        title: row.listing_title,
        type: row.listing_type,
        district: row.listing_district,
      },
      userFullName: row.user_full_name,
      sellerFullName: row.seller_full_name,
    })),
  };
}
