// REPORTS controllers: read the request, call the service, send the response.
import { REPORT_REASON, REPORTS } from "@realestate/shared";
import { httpError } from "../../middleware/errorHandler.js";
import * as service from "./reports.service.js";

const REASONS = Object.values(REPORT_REASON);

function readId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, "id must be a positive number");
  return id;
}

// POST /api/listings/:id/report   (logged in)
// in:  { reason, details? }   reason: REPORT_REASON; details required for "other"
// out: 201 { report: Report } · 400 own listing / bad input · 404 not live · 409 already reported
//      · 429 too many today
export async function create(req, res) {
  const listingId = readId(req.params.id);
  const { reason, details } = req.body ?? {};
  if (!REASONS.includes(reason)) throw httpError(400, "Choose a reason");
  const text = typeof details === "string" ? details.trim() : "";
  if (details !== undefined && details !== null && typeof details !== "string") {
    throw httpError(400, "details must be text");
  }
  if (text.length > REPORTS.DETAILS_MAX_LENGTH) {
    throw httpError(400, `Details can be at most ${REPORTS.DETAILS_MAX_LENGTH} characters`);
  }
  if (reason === REPORT_REASON.OTHER && !text) {
    throw httpError(400, "Tell us what's wrong with this listing");
  }
  const result = await service.createReport(req.user.id, listingId, {
    reason,
    details: text || null,
  });
  res.status(201).json(result);
}

// GET /api/admin/reports?status=open|resolved   (admin; default open)
// out: 200 { items: Report[] }
export async function list(req, res) {
  const status = req.query.status ?? "open";
  if (status !== "open" && status !== "resolved") {
    throw httpError(400, "status must be open or resolved");
  }
  res.json(await service.listReports(status));
}

// PATCH /api/admin/reports/:id   (admin)
// in:  { action: "dismiss" | "hide" }
// out: 200 { report: Report, closed }   closed = how many reports this closed
export async function resolve(req, res) {
  const id = readId(req.params.id);
  const action = req.body?.action;
  if (action !== "dismiss" && action !== "hide") {
    throw httpError(400, "action must be dismiss or hide");
  }
  res.json(await service.resolveReport(id, req.user.id, action));
}
