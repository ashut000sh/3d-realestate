// requireAuth: rejects requests without a valid token and sets req.user = { id, role }.
// requireRole(ROLES.ADMIN): use after requireAuth to limit a route to one role.
// signToken / verifySession: the only place JWTs are made and checked.
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { query } from "../config/db.js";

// 7 days so people aren't logged out mid-week; there is no refresh token yet.
const TOKEN_EXPIRY = "7d";

export function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

// Returns { id, role } or null if the token is missing, tampered with or expired, the account
// no longer exists, or the password changed after the token was made (that logs out every
// other device when someone changes or resets their password).
export async function verifySession(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    return null;
  }
  const { rows } = await query("SELECT password_changed_at FROM users WHERE id = $1", [payload.id]);
  if (rows.length === 0) return null;
  const changedAt = rows[0].password_changed_at;
  // iat is in whole seconds; password_changed_at is stored rounded down to the second too
  // (passwordChangedNow), so the token made right after a change is still valid.
  if (changedAt && payload.iat < Math.floor(changedAt.getTime() / 1000)) return null;
  return { id: payload.id, role: payload.role };
}

// The moment to store in users.password_changed_at, rounded down to the second like a token's
// iat. Made here, on the same clock as signToken, not with the database's now().
export function passwordChangedNow() {
  return new Date(Math.floor(Date.now() / 1000) * 1000);
}

// Optional login on public routes: { id, role } when a valid token is sent, else null.
export function readViewer(req) {
  const header = req.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? verifySession(header.slice(7)) : Promise.resolve(null);
}

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Not logged in" });

  const user = await verifySession(token);
  if (!user) return res.status(401).json({ error: "Session expired, please log in again" });

  req.user = user;
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "You don't have access to this" });
    }
    next();
  };
}
