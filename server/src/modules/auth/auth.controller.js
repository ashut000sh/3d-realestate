// AUTH controllers: read the request, call the service, send the response.
// No SQL in here. Database work belongs in auth.service.js.
import { LIMITS, ROLES } from "@realestate/shared";
import { httpError } from "../../middleware/errorHandler.js";
import * as authService from "./auth.service.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\d{10}$/;

// POST /api/auth/signup   (public)
// in:  { fullName, email, phone, password, role: "buyer" | "seller" }
// out: 201 { userId, otpSentTo }
export async function signup(req, res) {
  const { fullName, email, phone, password, role } = req.body ?? {};

  if (typeof fullName !== "string" || fullName.trim().length < 2) {
    throw httpError(400, "Full name is required");
  }
  if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
    throw httpError(400, "A valid email is required");
  }
  if (phone && !PHONE_PATTERN.test(phone)) {
    throw httpError(400, "Phone must be 10 digits");
  }
  readNewPassword(password);
  // Nobody can sign up as admin
  if (role !== ROLES.BUYER && role !== ROLES.SELLER) {
    throw httpError(400, "Role must be buyer or seller");
  }

  const result = await authService.signup({
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone || null,
    password,
    role,
  });
  res.status(201).json(result);
}

// POST /api/auth/verify-otp   (public)
// in:  { userId, otp }
// out: 200 { token, user: User }
export async function verifyOtp(req, res) {
  const { userId, otp } = req.body ?? {};
  const id = readUserId(userId);
  const otpPattern = new RegExp(`^\\d{${LIMITS.OTP_LENGTH}}$`);
  if (typeof otp !== "string" || !otpPattern.test(otp)) {
    throw httpError(400, `The code must be ${LIMITS.OTP_LENGTH} digits`);
  }
  res.json(await authService.verifyOtp({ userId: id, otp }));
}

// POST /api/auth/resend-otp   (public)
// in:  { userId }
// out: 200 { otpSentTo }
export async function resendOtp(req, res) {
  const id = readUserId(req.body?.userId);
  res.json(await authService.resendOtp({ userId: id }));
}

// POST /api/auth/login   (public)
// in:  { email, password }
// out: 200 { token, user: User } · 401 wrong email or password · 403 { error, userId } if email not verified
export async function login(req, res) {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    throw httpError(400, "Email and password are required");
  }
  res.json(await authService.login({ email: email.trim().toLowerCase(), password }));
}

// POST /api/auth/demo-login   (public, only on a demo server)
// in:  { role: "buyer" | "seller" }
// out: 200 { token, user: User } · 404 this server has no demo accounts
export async function demoLogin(req, res) {
  const { role } = req.body ?? {};
  if (role !== ROLES.BUYER && role !== ROLES.SELLER) {
    throw httpError(400, "Role must be buyer or seller");
  }
  res.json(await authService.demoLogin(role));
}

// GET /api/auth/me   (logged in)
// in:  -
// out: 200 { user: User }
export async function me(req, res) {
  res.json(await authService.getMe(req.user.id));
}

// PATCH /api/auth/me   (logged in)
// in:  any of { fullName, phone, emailNotifications }   (leave a field out to keep it)
//      phone: 10 digits, or "" / null to remove it · emailNotifications: true / false
// out: 200 { user: User }
// The email can't be changed here (it is the login and was verified with a code).
export async function updateMe(req, res) {
  const { fullName, phone, emailNotifications } = req.body ?? {};
  const changes = {};
  if (fullName !== undefined) {
    if (typeof fullName !== "string" || fullName.trim().length < 2) {
      throw httpError(400, "Full name is required");
    }
    changes.fullName = fullName.trim();
  }
  if (phone !== undefined) {
    if (phone !== null && phone !== "" && !PHONE_PATTERN.test(phone)) {
      throw httpError(400, "Phone must be 10 digits");
    }
    changes.phone = phone || null;
  }
  if (emailNotifications !== undefined) {
    if (typeof emailNotifications !== "boolean") {
      throw httpError(400, "emailNotifications must be true or false");
    }
    changes.emailNotifications = emailNotifications;
  }
  if (Object.keys(changes).length === 0) throw httpError(400, "Nothing to change");
  res.json(await authService.updateProfile(req.user.id, changes));
}

// POST /api/auth/change-password   (logged in)
// in:  { currentPassword, newPassword }
// out: 200 { token, user: User }  · 400 wrong current password
// Other devices are logged out; use the returned token on this one.
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof currentPassword !== "string" || !currentPassword) {
    throw httpError(400, "Enter your current password");
  }
  readNewPassword(newPassword);
  res.json(await authService.changePassword(req.user.id, { currentPassword, newPassword }));
}

// POST /api/auth/forgot-password   (public)
// in:  { email }
// out: 200 { message }  (the same whether or not the email has an account)
export async function forgotPassword(req, res) {
  const email = readEmail(req.body?.email);
  await authService.forgotPassword({ email });
  res.json({ message: "If an account exists for this email, we have sent a code" });
}

// POST /api/auth/reset-password   (public)
// in:  { email, otp, password }
// out: 200 { token, user: User }  (logged in; other devices are logged out)
export async function resetPassword(req, res) {
  const { otp, password } = req.body ?? {};
  const email = readEmail(req.body?.email);
  const otpPattern = new RegExp(`^\\d{${LIMITS.OTP_LENGTH}}$`);
  if (typeof otp !== "string" || !otpPattern.test(otp)) {
    throw httpError(400, `The code must be ${LIMITS.OTP_LENGTH} digits`);
  }
  readNewPassword(password);
  res.json(await authService.resetPassword({ email, otp, password }));
}

function readEmail(value) {
  if (typeof value !== "string" || !EMAIL_PATTERN.test(value.trim())) {
    throw httpError(400, "A valid email is required");
  }
  return value.trim().toLowerCase();
}

function readNewPassword(value) {
  if (typeof value !== "string" || value.length < LIMITS.PASSWORD_MIN_LENGTH) {
    throw httpError(400, `Password must be at least ${LIMITS.PASSWORD_MIN_LENGTH} characters`);
  }
}

// userId may arrive as 7 or "7"
function readUserId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, "userId is required");
  return id;
}
