// NOTIFICATIONS routes: the bell in the navbar.
// URLs come from shared/api-endpoints.js, shapes are in docs/API.md -> "NOTIFICATIONS".
import { Router } from "express";
import { API } from "@realestate/shared";
import { requireAuth } from "../../middleware/auth.js";
import * as controller from "./notifications.controller.js";

const router = Router();

router.get(API.NOTIFICATIONS.LIST, requireAuth, controller.list);
router.post(API.NOTIFICATIONS.READ_ALL, requireAuth, controller.readAll);
router.post(API.NOTIFICATIONS.READ_ONE, requireAuth, controller.readOne);

export default router;
