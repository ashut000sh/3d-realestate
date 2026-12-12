// SAVED SEARCHES routes: "Save this search" on the Search page, listed on the Saved page.
// URLs come from shared/api-endpoints.js, shapes are in docs/API.md -> "SAVED SEARCHES".
import { Router } from "express";
import { API } from "@realestate/shared";
import { requireAuth } from "../../middleware/auth.js";
import * as controller from "./saved-searches.controller.js";

const router = Router();

router.get(API.SAVED_SEARCHES.LIST, requireAuth, controller.list);
router.post(API.SAVED_SEARCHES.CREATE, requireAuth, controller.create);
router.patch(API.SAVED_SEARCHES.UPDATE, requireAuth, controller.update);
router.delete(API.SAVED_SEARCHES.REMOVE, requireAuth, controller.remove);

export default router;
