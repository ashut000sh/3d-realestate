// NOTIFICATIONS controllers: read the request, call the service, send the response.
import { httpError } from "../../middleware/errorHandler.js";
import * as service from "./notifications.service.js";

// GET /api/notifications   (logged in)
// out: 200 { notifications: Notification[], unread: number }   newest first
export async function list(req, res) {
  res.json(await service.listNotifications(req.user.id));
}

// POST /api/notifications/:id/read   (logged in)
// out: 200 { notification }   404 if it isn't yours
export async function readOne(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, "id must be a positive number");
  res.json(await service.markRead(req.user.id, id));
}

// POST /api/notifications/read-all   (logged in)
// out: 200 { unread: 0 }
export async function readAll(req, res) {
  res.json(await service.markAllRead(req.user.id));
}
