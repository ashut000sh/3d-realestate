// Frontend side of the PAYMENTS module. Shapes: docs/API.md -> PAYMENTS.
import { API, buildPath } from "@realestate/shared";
import { request } from "./api.js";

// -> { provider, amount, redirectUrl } (Khalti) or { provider, amount, form } (eSewa)
export const startPayment = (bookingId, provider) =>
  request("POST", buildPath(API.PAYMENTS.START, { id: bookingId }), { body: { provider } });

// body: { provider: "khalti", pidx } or { provider: "esewa", data }
// -> { result: "paid" | "pending" | "failed", booking }
export const verifyPayment = (body) => request("POST", API.PAYMENTS.VERIFY, { body });

// Admin
export const markRefunded = (bookingId) =>
  request("POST", buildPath(API.PAYMENTS.MARK_REFUNDED, { id: bookingId })).then((d) => d.booking);

// Sends the browser to the gateway. eSewa needs a real form POST (it won't take a link).
export function goToGateway(started) {
  if (started.redirectUrl) {
    window.location.assign(started.redirectUrl);
    return;
  }
  const form = document.createElement("form");
  form.method = "POST";
  form.action = started.form.action;
  for (const [name, value] of Object.entries(started.form.fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}
