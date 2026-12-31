// STATS controllers: read the request, call the service, send the response.
import { STATS, VIEW_KIND } from "@realestate/shared";
import { readViewer } from "../../middleware/auth.js";
import { httpError } from "../../middleware/errorHandler.js";
import { isKnownBot } from "../../utils/bots.js";
import * as statsService from "./stats.service.js";

const KINDS = Object.values(VIEW_KIND);
const SESSION_KEY_PATTERN = new RegExp(`^[A-Za-z0-9_-]{8,${STATS.SESSION_KEY_MAX_LENGTH}}$`);

// POST /api/listings/:id/views   (public)
// in:  { kind: "page" | "tour", sessionKey? }   sessionKey is required when not logged in
// out: 200 { counted: boolean }   false = already counted today, or this view never counts: the
//      owner, an admin, a known bot, or a home that is not in the search now
//      404 if the listing isn't public
export async function recordView(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, "id must be a positive number");
  const { kind, sessionKey } = req.body ?? {};
  if (!KINDS.includes(kind)) throw httpError(400, `kind must be one of: ${KINDS.join(", ")}`);

  // Public route: the token is optional. Logged-in viewers are counted by user id.
  const viewer = await readViewer(req);
  const validKey = typeof sessionKey === "string" && SESSION_KEY_PATTERN.test(sessionKey);
  if (!viewer && !validKey) {
    throw httpError(
      400,
      "sessionKey is required when not logged in (8-64 letters, digits, - or _)",
    );
  }

  if (isKnownBot(req.get("user-agent"))) return res.json({ counted: false });
  res.json(await statsService.recordView(id, kind, viewer, validKey ? sessionKey : null));
}

// GET /api/listings/mine/stats   (seller)
// in:  -
// out: 200 { windowDays, days: string[], items: ListingStats[] }   (ListingStats: docs/API.md)
export async function mine(req, res) {
  res.json(await statsService.getSellerStats(req.user.id));
}
