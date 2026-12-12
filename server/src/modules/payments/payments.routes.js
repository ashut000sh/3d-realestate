// PAYMENTS routes: Khalti and eSewa for short stays.
// URLs come from shared/api-endpoints.js, shapes are in docs/API.md -> "PAYMENTS".
import { Router } from "express";
import { API, ROLES } from "@realestate/shared";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import * as controller from "./payments.controller.js";

const router = Router();

router.post(API.PAYMENTS.START, requireAuth, controller.start);
router.post(API.PAYMENTS.VERIFY, requireAuth, controller.verify);
router.post(
  API.PAYMENTS.MARK_REFUNDED,
  requireAuth,
  requireRole(ROLES.ADMIN),
  controller.markRefunded,
);

export default router;
