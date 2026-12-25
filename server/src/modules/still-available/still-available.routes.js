// STILL-AVAILABLE routes: a seller confirms, pauses or closes a listing.
// URLs come from shared/api-endpoints.js, shapes are in docs/API.md -> "STILL AVAILABLE".
import { Router } from "express";
import { API, ROLES } from "@realestate/shared";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { rateLimit } from "../../middleware/rateLimit.js";
import * as controller from "./still-available.controller.js";

const router = Router();
const linkLimit = rateLimit({ max: 30, windowMs: 60_000, name: "still-available" });

router.patch(API.STILL_AVAILABLE.ANSWER, requireAuth, requireRole(ROLES.SELLER), controller.answer);
router.post(API.STILL_AVAILABLE.LINK_CHECK, linkLimit, controller.checkLink);
router.post(API.STILL_AVAILABLE.LINK_ANSWER, linkLimit, controller.answerByLink);

export default router;
