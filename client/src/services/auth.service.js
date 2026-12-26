// Frontend side of the AUTH module. Shapes: docs/API.md -> AUTH.
// One service file per backend module, so a bug in login/OTP is in auth.service.js
// (frontend) or server/src/modules/auth/ (backend). Nowhere else.
import { API } from "@realestate/shared";
import { request, tokenStore } from "./api.js";

export const signup = (form) => request("POST", API.AUTH.SIGNUP, { body: form });

export const verifyOtp = async (userId, otp) => {
  const data = await request("POST", API.AUTH.VERIFY_OTP, { body: { userId, otp } });
  tokenStore.set(data.token);
  return data.user;
};

export const resendOtp = (userId) => request("POST", API.AUTH.RESEND_OTP, { body: { userId } });

export const login = async (email, password) => {
  const data = await request("POST", API.AUTH.LOGIN, { body: { email, password } });
  tokenStore.set(data.token);
  return data.user;
};

// Demo server only: a made-up buyer or seller, without a password
export const demoLogin = async (role) => {
  const data = await request("POST", API.AUTH.DEMO_LOGIN, { body: { role } });
  tokenStore.set(data.token);
  return data.user;
};

export const getMe = () => request("GET", API.AUTH.ME).then((d) => d.user);

// Forgot password: emails a code (same answer whether or not the email has an account)
export const forgotPassword = (email) =>
  request("POST", API.AUTH.FORGOT_PASSWORD, { body: { email } });

// Code + new password: logs in (other devices are logged out)
export const resetPassword = async (email, otp, password) => {
  const data = await request("POST", API.AUTH.RESET_PASSWORD, { body: { email, otp, password } });
  tokenStore.set(data.token);
  return data.user;
};

// Account settings
export const updateProfile = (profile) =>
  request("PATCH", API.AUTH.ME, { body: profile }).then((d) => d.user);

// Keeps this device logged in with the new token; every other device is logged out
export const changePassword = async (currentPassword, newPassword) => {
  const data = await request("POST", API.AUTH.CHANGE_PASSWORD, {
    body: { currentPassword, newPassword },
  });
  tokenStore.set(data.token);
  return data.user;
};

export const logout = () => tokenStore.clear();
