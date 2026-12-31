// How often somebody may try. Without these limits a program could guess passwords all day.
// Every limit counts in two ways: by visitor (IP), and by account, so that many computers
// guessing at the same account are stopped too. In memory: a restart starts from zero.
import { rateLimit } from "../../middleware/rateLimit.js";

const MINUTE = 60_000;
const account = (req) => {
  const { email, userId } = req.body ?? {};
  if (typeof email === "string") return `email:${email.trim().toLowerCase()}`;
  return userId === undefined ? null : `user:${String(userId)}`;
};

const WAIT = "Too many attempts. Please wait 15 minutes and try again";
const wrongTries = (max, key) =>
  rateLimit({ max, windowMs: 15 * MINUTE, key, failuresOnly: true, message: WAIT });

// Wrong passwords
export const loginLimits = [wrongTries(30), wrongTries(10, account)];
// Wrong codes, on top of the 5 tries every code has (auth.service.js)
export const codeLimits = [wrongTries(30), wrongTries(15, account)];
// The demo accounts: no password to guess, but not without end either
export const demoLimit = rateLimit({ max: 60, windowMs: 15 * MINUTE, message: WAIT });
// The current password on the Account page (behind requireAuth)
export const changePasswordLimit = wrongTries(10, (req) => `user:${req.user.id}`);

// New accounts and new codes: every one costs an email
const ASKED = "Too many codes or new accounts. Please try again in an hour";
const perHour = (max, key) => rateLimit({ max, windowMs: 60 * MINUTE, key, message: ASKED });
export const sendLimits = [perHour(20), perHour(8, account)];
