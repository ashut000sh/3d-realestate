// REPORTS service: "Report this listing" and the admin's review of reports.
// Only this module writes listing_reports.
import { LISTING_STATUS, REPORT_STATUS, REPORTS } from "@realestate/shared";
import { query, transaction } from "../../config/db.js";
import { httpError } from "../../middleware/errorHandler.js";
import * as notifications from "../notifications/notifications.service.js";

// Columns for a Report (docs/API.md). "r" = listing_reports, "l" = listings.
const REPORT_COLUMNS = `
  r.id, r.listing_id, r.reason, r.details, r.status, r.created_at, r.resolved_at,
  l.title AS listing_title, l.status AS listing_status, l.seller_id,
  seller.full_name AS seller_full_name,
  reporter.id AS reporter_id, reporter.full_name AS reporter_full_name,
  reporter.email AS reporter_email,
  resolver.full_name AS resolved_by_name,
  (SELECT count(*)::int FROM listing_reports o
    WHERE o.listing_id = r.listing_id AND o.status = 'open') AS open_reports_on_listing`;

const REPORT_FROM = `
  listing_reports r
  JOIN listings l ON l.id = r.listing_id
  JOIN users seller ON seller.id = l.seller_id
  JOIN users reporter ON reporter.id = r.reporter_id
  LEFT JOIN users resolver ON resolver.id = r.resolved_by`;

function toReport(row) {
  return {
    id: row.id,
    reason: row.reason,
    details: row.details,
    status: row.status,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
    resolvedBy: row.resolved_by_name ?? null,
    listing: {
      id: row.listing_id,
      title: row.listing_title,
      status: row.listing_status,
      sellerId: row.seller_id,
      sellerFullName: row.seller_full_name,
    },
    reporter: { id: row.reporter_id, fullName: row.reporter_full_name, email: row.reporter_email },
    openReportsOnListing: row.open_reports_on_listing,
  };
}

async function getReport(id) {
  const { rows } = await query(`SELECT ${REPORT_COLUMNS} FROM ${REPORT_FROM} WHERE r.id = $1`, [
    id,
  ]);
  if (rows.length === 0) throw httpError(404, "Report not found");
  return toReport(rows[0]);
}

// A logged-in user reports a live listing. Not their own, not twice while the first is open,
// and at most REPORTS.PER_DAY in 24 hours.
export async function createReport(userId, listingId, { reason, details }) {
  const { rows } = await query("SELECT seller_id, status FROM listings WHERE id = $1", [listingId]);
  const listing = rows[0];
  if (!listing || listing.status !== LISTING_STATUS.LIVE) throw httpError(404, "Listing not found");
  if (listing.seller_id === userId) throw httpError(400, "You can't report your own listing");

  const recent = await query(
    `SELECT count(*)::int AS n FROM listing_reports
      WHERE reporter_id = $1 AND created_at > now() - interval '24 hours'`,
    [userId],
  );
  if (recent.rows[0].n >= REPORTS.PER_DAY) {
    throw httpError(429, "You've sent a lot of reports today. Please try again tomorrow");
  }

  try {
    const inserted = await query(
      `INSERT INTO listing_reports (listing_id, reporter_id, reason, details)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [listingId, userId, reason, details],
    );
    return { report: await getReport(inserted.rows[0].id) };
  } catch (err) {
    // listing_reports_one_open_idx: this person already has an open report on this listing
    if (err.code === "23505") {
      throw httpError(409, "You already reported this listing. Our team is looking at it");
    }
    throw err;
  }
}

// Admin list. "open": oldest first (work through them in order). "resolved": newest first.
export async function listReports(status) {
  const open = status === "open";
  const { rows } = await query(
    `SELECT ${REPORT_COLUMNS} FROM ${REPORT_FROM}
      WHERE ${open ? "r.status = $1" : "r.status <> $1"}
      ORDER BY ${open ? "r.created_at ASC, r.id ASC" : "r.resolved_at DESC, r.id DESC"}
      LIMIT 200`,
    [REPORT_STATUS.OPEN],
  );
  return { items: rows.map(toReport) };
}

// Admin decision on an open report:
//   "dismiss": nothing wrong, only this report is closed.
//   "hide":    the listing is archived and EVERY open report on it is closed as actioned.
// The seller (on hide) and each reporter whose report is closed are notified.
export async function resolveReport(reportId, adminId, action) {
  const report = await getReport(reportId);
  if (report.status !== REPORT_STATUS.OPEN) {
    throw httpError(400, "This report was already handled");
  }

  let closed; // [{ id, reporter_id }]
  if (action === "dismiss") {
    const { rows } = await query(
      `UPDATE listing_reports SET status = $2, resolved_at = now(), resolved_by = $3
        WHERE id = $1 AND status = $4 RETURNING id, reporter_id`,
      [reportId, REPORT_STATUS.DISMISSED, adminId, REPORT_STATUS.OPEN],
    );
    closed = rows;
  } else {
    closed = await transaction(async (client) => {
      await client.query("UPDATE listings SET status = $2 WHERE id = $1", [
        report.listing.id,
        LISTING_STATUS.ARCHIVED,
      ]);
      const { rows } = await client.query(
        `UPDATE listing_reports SET status = $2, resolved_at = now(), resolved_by = $3
          WHERE listing_id = $1 AND status = $4 RETURNING id, reporter_id`,
        [report.listing.id, REPORT_STATUS.ACTIONED, adminId, REPORT_STATUS.OPEN],
      );
      return rows;
    });
    await notifications.onListingHidden(report.listing, report.reason);
  }

  for (const row of closed) {
    await notifications.onReportResolved(row.reporter_id, report.listing, action === "hide");
  }
  return { report: await getReport(reportId), closed: closed.length };
}
