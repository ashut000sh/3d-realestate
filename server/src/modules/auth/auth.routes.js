// AUTH routes. Owner: M4. URLs come from shared/api-endpoints.js,
// request/response shapes are in docs/API.md -> "AUTH".
import { Router } from "express";
import { API } from "@realestate/shared";
import { requireAuth } from "../../middleware/auth.js";
import * as controller from "./auth.controller.js";
import {
  changePasswordLimit,
  codeLimits,
  demoLimit,
  loginLimits,
  sendLimits,
} from "./auth.limits.js";

const router = Router();

router.post(API.AUTH.SIGNUP, sendLimits, controller.signup);
router.post(API.AUTH.VERIFY_OTP, codeLimits, controller.verifyOtp);
router.post(API.AUTH.RESEND_OTP, sendLimits, controller.resendOtp);
router.post(API.AUTH.LOGIN, loginLimits, controller.login);
router.post(API.AUTH.DEMO_LOGIN, demoLimit, controller.demoLogin);
router.get(API.AUTH.ME, requireAuth, controller.me);
router.patch(API.AUTH.ME, requireAuth, controller.updateMe);
router.post(API.AUTH.CHANGE_PASSWORD, requireAuth, changePasswordLimit, controller.changePassword);
router.post(API.AUTH.FORGOT_PASSWORD, sendLimits, controller.forgotPassword);
router.post(API.AUTH.RESET_PASSWORD, codeLimits, controller.resetPassword);

export default router;
