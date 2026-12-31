// Headers that tell the browser to be careful. No extra package needed.
import { env } from "../config/env.js";

export function safeHeaders(_req, res, next) {
  res.set({
    "X-Content-Type-Options": "nosniff", // an uploaded file is never run as something else
    "X-Frame-Options": "SAMEORIGIN", // nobody can put our pages inside theirs
    "Referrer-Policy": "strict-origin-when-cross-origin",
    // The camera and microphone are not used; the phone's movement sensors are (360° pictures)
    "Permissions-Policy": "camera=(), microphone=(), payment=()",
  });
  if (env.HIDE_FROM_SEARCH) res.set("X-Robots-Tag", "noindex, nofollow");
  next();
}
