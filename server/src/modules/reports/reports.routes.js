// REPORTS routes: "Report this listing" and the admin's review.
// URLs come from shared/api-endpoints.js, shapes are in docs/API.md -> "REPORTS".
import { Router } from "express";
import { API, ROLES } from "@realestate/shared";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import * as controller from "./reports.controller.js";

const router = Router();

router.post(API.REPORTS.CREATE, requireAuth, controller.create);
router.get(API.REPORTS.LIST, requireAuth, requireRole(ROLES.ADMIN), controller.list);
router.patch(API.REPORTS.RESOLVE, requireAuth, requireRole(ROLES.ADMIN), controller.resolve);

export default router;
