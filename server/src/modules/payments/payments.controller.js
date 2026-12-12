// PAYMENTS controllers: read the request, call the service, send the response.
import { PAYMENT_PROVIDER } from "@realestate/shared";
import { httpError } from "../../middleware/errorHandler.js";
import * as service from "./payments.service.js";

const PROVIDERS = Object.values(PAYMENT_PROVIDER);

function readId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, "id must be a positive number");
  return id;
}

function readProvider(value) {
  if (!PROVIDERS.includes(value)) throw httpError(400, "provider must be khalti or esewa");
  return value;
}

// POST /api/bookings/:id/pay   (logged in, the guest)
// in:  { provider: "khalti" | "esewa" }
// out: 200 { provider, amount, redirectUrl }              Khalti: send the browser there
//      200 { provider, amount, form: { action, fields } } eSewa: POST these fields there
//      400 not a confirmed stay · 403 not yours · 409 already paid · 503 not set up
export async function start(req, res) {
  const id = readId(req.params.id);
  const provider = readProvider(req.body?.provider);
  res.json(await service.startPayment(id, req.user, provider));
}

// POST /api/payments/verify   (logged in, the guest)
// in:  { provider: "khalti", pidx } or { provider: "esewa", data }
// out: 200 { result: "paid" | "pending" | "failed", booking }
export async function verify(req, res) {
  const provider = readProvider(req.body?.provider);
  const { pidx, data } = req.body;
  if (provider === "khalti" && (typeof pidx !== "string" || !pidx)) {
    throw httpError(400, "pidx is required");
  }
  if (provider === "esewa" && (typeof data !== "string" || !data)) {
    throw httpError(400, "data is required");
  }
  res.json(await service.verifyPayment(req.user, { provider, pidx, data }));
}

// POST /api/admin/bookings/:id/refunded   (admin)
// out: 200 { booking }   400 if no refund is waiting
export async function markRefunded(req, res) {
  res.json(await service.markRefunded(readId(req.params.id)));
}
