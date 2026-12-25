// SHARE controllers: HTML (not JSON) pages for share links.
import { SHARE, TOUR_TIME, buildPath } from "@realestate/shared";
import { env } from "../../config/env.js";
import { getVisibleListing } from "../listings/listings.service.js";
import * as shareService from "./share.service.js";

const VIEWS = ["listing", "tour"];
const TIMES = Object.values(TOUR_TIME);

function sendHtml(res, status, html) {
  res
    .status(status)
    .set({
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      // Robots and people get different pages (see share.service.js), so caches must keep both
      Vary: "User-Agent",
      "Cache-Control": status === 200 ? "public, max-age=300" : "no-store",
    })
    .send(html);
}

// GET /share/listings/:id   (public)
// in:  query: ?view=tour (open the 3D tour instead of the listing page), &time=evening (TOUR_TIME)
// out: 200 text/html with Open Graph / Twitter tags, then a redirect to the website
//      404 text/html if the listing doesn't exist or is not public
export async function listing(req, res) {
  const id = Number(req.params.id);
  const view = VIEWS.includes(req.query.view) ? req.query.view : "listing";
  // Only a known time is passed on. Day is what a tour opens with anyway.
  const asked = TIMES.includes(req.query.time) ? req.query.time : TOUR_TIME.DAY;
  const time = view === "tour" && asked !== TOUR_TIME.DAY ? asked : null;

  let found;
  try {
    if (!Number.isInteger(id) || id <= 0) throw Object.assign(new Error(), { status: 404 });
    // No viewer on purpose: only public listings get a preview, even for their owner
    found = (await getVisibleListing(id, null)).listing;
  } catch (err) {
    if (err.status === 404) return sendHtml(res, 404, shareService.renderNotFoundPage());
    throw err;
  }

  const path = buildPath(SHARE.LISTING, { id });
  const query = view === "tour" ? `?view=tour${time ? `&time=${time}` : ""}` : "";
  const shareUrl = `${env.PUBLIC_SERVER_URL}${path}${query}`;
  const forBot = shareService.isPreviewBot(req.get("user-agent"));
  sendHtml(res, 200, shareService.renderListingPage(found, { view, time, shareUrl, forBot }));
}
