// Frontend side of the REPORTS module. Shapes: docs/API.md -> REPORTS.
import { API, buildPath } from "@realestate/shared";
import { request } from "./api.js";

export const reportListing = (listingId, { reason, details }) =>
  request("POST", buildPath(API.REPORTS.CREATE, { id: listingId }), {
    body: { reason, details },
  }).then((d) => d.report);

// Admin only. status: "open" | "resolved"
export const getReports = (status) =>
  request("GET", API.REPORTS.LIST, { query: { status } }).then((d) => d.items);

// action: "dismiss" | "hide"  ->  { report, closed }
export const resolveReport = (id, action) =>
  request("PATCH", buildPath(API.REPORTS.RESOLVE, { id }), { body: { action } });
