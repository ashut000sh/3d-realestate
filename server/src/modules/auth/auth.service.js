// AUTH service: all database queries for this module live here.
// Controllers call these functions; nothing else touches the auth tables.
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { LIMITS, ROLES } from "@realestate/shared";
import { query } from "../../config/db.js";
import { env } from "../../config/env.js";
import { httpError } from "../../middleware/errorHandler.js";
import { passwordChangedNow, signToken } from "../../middleware/auth.js";
import { emailEnabled } from "../../utils/mailer.js";
import { toCamel } from "../../utils/toCamel.js";
import { sendOtpEmail } from "./auth.mail.js";

// "sita@gmail.com" -> "s***@gmail.com"
export function maskEmail(email) {
  const [name, domain] = email.split("@");
  return `${name[0]}***@${domain}`;
}

// What a code is for (otp_codes.purpose): the signup email, or a forgotten password.
const PURPOSE = { VERIFY: "verify", RESET: "reset" };

// Makes a new OTP, stores only its hash, and emails it.
export async function issueOtp(userId, email, purpose = PURPOSE.VERIFY) {
  const code = String(crypto.randomInt(0, 10 ** LIMITS.OTP_LENGTH)).padStart(
    LIMITS.OTP_LENGTH,
    "0",
  );
  const codeHash = await bcrypt.hash(code, 8);
  await query(
    `INSERT INTO otp_codes (user_id, code_hash, expires_at, purpose)
     VALUES ($1, $2, now() + make_interval(mins => $3), $4)`,
    [userId, codeHash, LIMITS.OTP_EXPIRY_MINUTES, purpose],
  );
  await sendOtpEmail(email, code, purpose);
}

// true if a code for this purpose was sent less than OTP_RESEND_SECONDS ago.
// otp_codes has no created_at, so work it out from expires_at.
async function sentRecently(userId, purpose) {
  const { rows } = await query(
    `SELECT 1 FROM otp_codes
     WHERE user_id = $1 AND purpose = $4
       AND expires_at - make_interval(mins => $2) > now() - make_interval(secs => $3)
     LIMIT 1`,
    [userId, LIMITS.OTP_EXPIRY_MINUTES, LIMITS.OTP_RESEND_SECONDS, purpose],
  );
  return rows.length > 0;
}

export async function signup({ fullName, email, phone, password, role }) {
  // Without email nobody could ever get the code. (In development it is in the server console.)
  if (env.NODE_ENV === "production" && !emailEnabled()) {
    throw httpError(403, "New accounts are not open on this site yet");
  }
  const existing = await query("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rows.length > 0) throw httpError(409, "This email is already registered");

  const passwordHash = await bcrypt.hash(password, 10);
  let user;
  try {
    const { rows } = await query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email`,
      [fullName, email, phone ?? null, passwordHash, role],
    );
    user = rows[0];
  } catch (err) {
    // Two signups with the same email at the same moment
    if (err.code === "23505") throw httpError(409, "This email is already registered");
    throw err;
  }

  await issueOtp(user.id, user.email);
  return { userId: user.id, otpSentTo: maskEmail(user.email) };
}

// Wrong guesses allowed per code. After that the code is used up: press "Resend" for a new one.
export const MAX_OTP_ATTEMPTS = 5;

const USER_COLUMNS =
  "id, full_name, email, phone, role, is_verified, email_notifications, created_at";

// Compared against when the email doesn't exist, so a wrong email takes as long as a
// wrong password and nobody can probe which emails are registered by timing.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

async function findUserById(userId) {
  const { rows } = await query(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [userId]);
  return rows[0] ?? null;
}

function withToken(row) {
  const user = toCamel(row);
  return { token: signToken(user), user };
}

// Checks a code and uses it up, or throws. Only the newest unused code for this purpose
// counts: pressing "Resend" makes older codes useless.
async function useCode(userId, otp, purpose) {
  const { rows } = await query(
    `SELECT id, code_hash FROM otp_codes
     WHERE user_id = $1 AND purpose = $3 AND used_at IS NULL AND expires_at > now() AND attempts < $2
     ORDER BY id DESC LIMIT 1`,
    [userId, MAX_OTP_ATTEMPTS, purpose],
  );
  const code = rows[0];
  if (!code) throw httpError(400, "This code has expired. Please request a new one");
  if (!(await bcrypt.compare(otp, code.code_hash))) {
    // Count the wrong try in one statement, so guesses sent at the same time are all counted.
    // The last allowed wrong try also uses the code up.
    const counted = await query(
      `UPDATE otp_codes
          SET attempts = attempts + 1,
              used_at = CASE WHEN attempts + 1 >= $2 THEN now() ELSE used_at END
        WHERE id = $1
        RETURNING attempts`,
      [code.id, MAX_OTP_ATTEMPTS],
    );
    const left = MAX_OTP_ATTEMPTS - counted.rows[0].attempts;
    if (left <= 0) throw httpError(429, "Too many incorrect codes. Please request a new one");
    throw httpError(400, `Wrong code. ${left} ${left === 1 ? "try" : "tries"} left`);
  }
  // Used: this one and any older ones for the same purpose
  await query(
    "UPDATE otp_codes SET used_at = now() WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL",
    [userId, purpose],
  );
}

export async function verifyOtp({ userId, otp }) {
  const user = await findUserById(userId);
  if (!user) throw httpError(404, "Account not found");
  if (user.is_verified) throw httpError(409, "This account is already verified, please log in");

  await useCode(userId, otp, PURPOSE.VERIFY);
  const updated = await query(
    `UPDATE users SET is_verified = true WHERE id = $1 RETURNING ${USER_COLUMNS}`,
    [userId],
  );
  return withToken(updated.rows[0]);
}

export async function resendOtp({ userId }) {
  const user = await findUserById(userId);
  if (!user) throw httpError(404, "Account not found");
  if (user.is_verified) throw httpError(409, "This account is already verified, please log in");

  if (await sentRecently(userId, PURPOSE.VERIFY)) {
    throw httpError(429, `Please wait ${LIMITS.OTP_RESEND_SECONDS} seconds before asking again`);
  }

  await issueOtp(user.id, user.email);
  return { otpSentTo: maskEmail(user.email) };
}

export async function login({ email, password }) {
  const { rows } = await query(
    `SELECT ${USER_COLUMNS}, password_hash FROM users WHERE email = $1`,
    [email],
  );
  const row = rows[0];
  const passwordOk = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !passwordOk) throw httpError(401, "Incorrect email or password");

  if (!row.is_verified) {
    throw httpError(403, "Please verify your email first", { userId: row.id });
  }

  delete row.password_hash;
  return withToken(row);
}

// Two made-up accounts that everybody shares (DEMO_BUYER and DEMO_SELLER in server/.env).
// Their password is never sent to the website. The role is checked too, so a wrong setting
// can never hand out an admin.
const DEMO_EMAIL = { [ROLES.BUYER]: env.DEMO_BUYER, [ROLES.SELLER]: env.DEMO_SELLER };
const isDemo = (email) => Object.values(DEMO_EMAIL).includes(email);

export async function demoLogin(role) {
  const { rows } = await query(
    `SELECT ${USER_COLUMNS} FROM users WHERE email = $1 AND role = $2 AND is_verified`,
    [DEMO_EMAIL[role], role],
  );
  if (!rows[0]) throw httpError(404, "This site has no shared accounts");
  return withToken(rows[0]);
}

export async function getMe(userId) {
  const user = await findUserById(userId);
  // Token is valid but the account was deleted since it was issued
  if (!user) throw httpError(401, "Account not found, please log in again");
  return { user: toCamel(user) };
}

// ----- Forgot password -----

// Always answers the same way, whether or not the email has an account, so nobody can use
// this form to find out who is registered. The email itself is sent in the background for
// the same reason (sending takes time, and only real accounts get one).
export async function forgotPassword({ email }) {
  const { rows } = await query("SELECT id, email FROM users WHERE email = $1", [email]);
  const user = rows[0];
  if (!user) {
    await bcrypt.hash("same-work-as-a-real-code", 8);
    return;
  }
  // Asked again within a minute: the last code is still valid, so send nothing new
  if (await sentRecently(user.id, PURPOSE.RESET)) return;
  issueOtp(user.id, user.email, PURPOSE.RESET).catch((err) =>
    console.warn("Could not issue a reset code:", err.message),
  );
}

// Checks the emailed code, sets the new password and logs the person in. Entering the code also
// proves the email is theirs, so an account that was never verified becomes verified.
export async function resetPassword({ email, otp, password }) {
  const { rows } = await query("SELECT id FROM users WHERE email = $1", [email]);
  // No account: the same answer as an account with no valid code
  if (!rows[0]) throw httpError(400, "This code has expired. Please request a new one");
  const userId = rows[0].id;

  await useCode(userId, otp, PURPOSE.RESET);
  const passwordHash = await bcrypt.hash(password, 10);
  const updated = await query(
    `UPDATE users SET password_hash = $2, password_changed_at = $3, is_verified = true
      WHERE id = $1 RETURNING ${USER_COLUMNS}`,
    [userId, passwordHash, passwordChangedNow()],
  );
  return withToken(updated.rows[0]);
}

// ----- Account settings (logged in) -----

// changes: any of { fullName, phone, emailNotifications } (already checked by the controller)
const PROFILE_COLUMNS = {
  fullName: "full_name",
  phone: "phone",
  emailNotifications: "email_notifications",
};

export async function updateProfile(userId, changes) {
  const account = await findUserById(userId);
  if (account && isDemo(account.email)) {
    throw httpError(403, "This is a shared account, so its details cannot be changed");
  }
  const fields = Object.keys(PROFILE_COLUMNS).filter((key) => changes[key] !== undefined);
  const sets = fields.map((key, i) => `${PROFILE_COLUMNS[key]} = $${i + 2}`);
  const { rows } = await query(
    `UPDATE users SET ${sets.join(", ")} WHERE id = $1 RETURNING ${USER_COLUMNS}`,
    [userId, ...fields.map((key) => changes[key])],
  );
  if (!rows[0]) throw httpError(401, "Account not found, please log in again");
  return { user: toCamel(rows[0]) };
}

// Needs the current password. Returns a fresh token: this device stays logged in, every other
// device is logged out (their tokens are older than password_changed_at).
export async function changePassword(userId, { currentPassword, newPassword }) {
  const { rows } = await query("SELECT password_hash FROM users WHERE id = $1", [userId]);
  if (!rows[0]) throw httpError(401, "Account not found, please log in again");
  if (!(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
    throw httpError(400, "Your current password is incorrect");
  }
  const passwordHash = await bcrypt.hash(newPassword, 10);
  const updated = await query(
    `UPDATE users SET password_hash = $2, password_changed_at = $3
      WHERE id = $1 RETURNING ${USER_COLUMNS}`,
    [userId, passwordHash, passwordChangedNow()],
  );
  return withToken(updated.rows[0]);
}
