// Simple rate limit, in memory (one server process). No extra package needed.
//   router.get(path, rateLimit({ max: 30, windowMs: 60_000, name: "walking-route" }), handler)
// Over the limit: 429 { error } and a Retry-After header (seconds).
//   key: who is counted. Default: the visitor's IP. (req) => string, or null to not count this request
//   failuresOnly: a request that worked is taken off the count again (login: only wrong tries count)
//   message: the error text over the limit
// Behind a proxy (Render, nginx, Cloudflare Tunnel) set TRUST_PROXY, so req.ip is the visitor's IP.
const byIp = (req) => req.ip ?? "unknown";

export function rateLimit({ max, windowMs, name, key = byIp, failuresOnly = false, message }) {
  const hits = new Map(); // who -> { count, resetAt }

  // Forget old windows now and then, so the map can't grow forever
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [who, entry] of hits) if (entry.resetAt <= now) hits.delete(who);
  }, windowMs);
  sweep.unref?.(); // don't keep the process (or tests) alive

  return (req, res, next) => {
    const who = key(req);
    if (who === null) return next();
    const now = Date.now();
    let entry = hits.get(who);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(who, entry);
    }
    // Counted before the work starts, so many tries sent at the same moment are all counted
    entry.count += 1;
    if (entry.count > max) {
      res.set("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({
        error: message ?? `Too many requests${name ? ` (${name})` : ""}. Please wait a minute.`,
      });
    }
    if (failuresOnly) {
      res.on("finish", () => {
        if (res.statusCode < 400) entry.count -= 1;
      });
    }
    next();
  };
}
