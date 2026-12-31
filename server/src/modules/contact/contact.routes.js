// CONTACT routes: messages to the Aawas team, and the admin's list of them.
// URLs come from shared/api-endpoints.js, shapes are in docs/API.md -> "CONTACT".
import { Router } from "express";
import { API, CONTACT, ROLES } from "@realestate/shared";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { rateLimit } from "../../middleware/rateLimit.js";
import * as controller from "./contact.controller.js";

const router = Router();
const admin = [requireAuth, requireRole(ROLES.ADMIN)];

// Open to everyone, so it is counted for each visitor
const sendLimit = rateLimit({
  max: CONTACT.PER_HOUR,
  windowMs: 60 * 60_000,
  message: "You have sent several messages already. Please try again in an hour.",
});

router.post(API.CONTACT.SEND, sendLimit, controller.send);
router.get(API.CONTACT.LIST, admin, controller.list);
router.patch(API.CONTACT.ANSWERED, admin, controller.markAnswered);

export default router;
