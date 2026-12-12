// PAYMENTS service: paying for a confirmed short stay with Khalti or eSewa.
//   startPayment  -> a payments row + where the browser goes next
//   verifyPayment -> back from the gateway: ask the gateway, then mark the stay paid
//   markRefunded  -> admin, after sending the money back by hand
// The browser's word is never trusted: only the gateway's own answer marks a stay paid.
import crypto from "node:crypto";
import { BOOKING_KIND, BOOKING_STATUS, PAYMENT_PROVIDER, PAYMENT_STATUS } from "@realestate/shared";
import { query, transaction } from "../../config/db.js";
import { env } from "../../config/env.js";
import { httpError } from "../../middleware/errorHandler.js";
import { getBooking } from "../bookings/bookings.service.js";
import * as notifications from "../notifications/notifications.service.js";
import { esewa, khalti } from "./providers.js";

const GATEWAYS = { [PAYMENT_PROVIDER.KHALTI]: khalti, [PAYMENT_PROVIDER.ESEWA]: esewa };

// Website page the gateways send people back to. Must match ROUTES.PAYMENT_RETURN.
// A path, not ?provider=..., because eSewa adds its own "?data=..." to the URL.
const returnUrl = (provider) => `${env.CLIENT_URL}/payment/${provider}`;

// "2026-12-21" -> "21 Dec"
const shortDay = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
};

// Guest starts paying for their confirmed stay.
// Returns { provider, redirectUrl } for Khalti, or { provider, form: { action, fields } } for eSewa.
export async function startPayment(bookingId, user, provider) {
  const gateway = GATEWAYS[provider];
  if (!gateway.enabled()) throw httpError(503, "This payment method isn't set up yet");

  const booking = await getBooking(bookingId);
  if (booking.userId !== user.id) throw httpError(403, "You can only pay for your own booking");
  if (booking.kind !== BOOKING_KIND.STAY) throw httpError(400, "Viewings are free");
  if (booking.paymentStatus !== PAYMENT_STATUS.UNPAID) {
    throw httpError(409, "This stay is already paid");
  }
  if (booking.status !== BOOKING_STATUS.CONFIRMED) {
    throw httpError(400, "You can pay once the host has confirmed your stay");
  }

  const amount = booking.totalPrice;
  const name = `${booking.listing.title}, ${shortDay(booking.date)} to ${shortDay(booking.checkOut)}`;

  let started;
  if (provider === PAYMENT_PROVIDER.KHALTI) {
    const { rows } = await query("SELECT full_name, email FROM users WHERE id = $1", [user.id]);
    const me = rows[0];
    started = await khalti.start({
      purchaseOrderId: `booking-${booking.id}-${Date.now()}`,
      amount,
      name: name.slice(0, 100),
      returnUrl: returnUrl(provider),
      // No phone: Khalti rejects numbers it considers invalid, and it is optional
      customer: { name: me.full_name, email: me.email },
    });
  } else {
    // Letters, numbers and hyphens only (eSewa's rule)
    const reference = `B${booking.id}-${crypto.randomUUID()}`;
    started = esewa.start({
      reference,
      amount,
      successUrl: returnUrl(provider),
      failureUrl: `${returnUrl(provider)}?failed=1`,
    });
  }

  await query(
    `INSERT INTO payments (booking_id, user_id, provider, amount, reference)
     VALUES ($1, $2, $3, $4, $5)`,
    [booking.id, user.id, provider, amount, started.reference],
  );
  const { reference: _ignored, ...next } = started;
  return { provider, amount, ...next };
}

// Back from the gateway. Khalti: { provider, pidx }. eSewa: { provider, data } (its ?data=).
// Returns { result: "paid" | "pending" | "failed", booking }. Safe to call more than once.
export async function verifyPayment(user, { provider, pidx, data }) {
  let reference;
  if (provider === PAYMENT_PROVIDER.KHALTI) {
    reference = pidx;
  } else {
    // The signature proves eSewa wrote it; the status API below proves it really happened
    reference = esewa.readReturn(data).transaction_uuid;
  }

  const { rows } = await query(
    "SELECT id, booking_id, user_id, provider, amount, status FROM payments WHERE reference = $1",
    [reference],
  );
  const payment = rows[0];
  if (!payment || payment.provider !== provider) throw httpError(404, "Payment not found");
  if (payment.user_id !== user.id) throw httpError(403, "This isn't your payment");

  if (payment.status === "completed") {
    return { result: "paid", booking: await getBooking(payment.booking_id) };
  }

  const amount = Number(payment.amount);
  const answer = await GATEWAYS[provider].check(reference, amount);

  if (answer.status === "pending") {
    return { result: "pending", booking: await getBooking(payment.booking_id) };
  }
  if (answer.status === "failed") {
    await query("UPDATE payments SET status = 'failed' WHERE id = $1 AND status = 'initiated'", [
      payment.id,
    ]);
    return { result: "failed", booking: await getBooking(payment.booking_id) };
  }

  // Completed at the gateway. Mark it paid once, even if two tabs verify at the same time.
  // false = not marked by this call: this same payment was marked by another call (fine), or
  // ANOTHER payment already paid this booking (the guest paid twice: that money must go back).
  const paidTwice = () =>
    console.warn(
      `Payment ${payment.id} (${provider} ${reference}) completed but booking ${payment.booking_id} was already paid: refund it`,
    );
  const markedNow = await transaction(async (client) => {
    const done = await client.query(
      `UPDATE payments SET status = 'completed', completed_at = now(),
              provider_transaction_id = $2
        WHERE id = $1 AND status <> 'completed'
          AND NOT EXISTS (SELECT 1 FROM payments p
                           WHERE p.booking_id = $3 AND p.status = 'completed')
        RETURNING id`,
      [payment.id, answer.transactionId, payment.booking_id],
    );
    if (done.rowCount === 0) {
      const self = await client.query("SELECT status FROM payments WHERE id = $1", [payment.id]);
      if (self.rows[0].status !== "completed") paidTwice();
      return false;
    }
    // A guest who cancelled while paying still gets the money back
    await client.query(
      `UPDATE bookings
          SET paid_at = now(),
              payment_status = CASE WHEN status = $2 THEN $3 ELSE $4 END
        WHERE id = $1`,
      [
        payment.booking_id,
        BOOKING_STATUS.CANCELLED,
        PAYMENT_STATUS.REFUND_DUE,
        PAYMENT_STATUS.PAID,
      ],
    );
    return true;
  }).catch((err) => {
    // payments_one_completed_idx: another payment for this booking completed at the same moment
    if (err.code === "23505") {
      paidTwice();
      return false;
    }
    throw err;
  });

  const booking = await getBooking(payment.booking_id);
  if (markedNow && booking.paymentStatus === PAYMENT_STATUS.PAID) {
    const seller = await query("SELECT seller_id FROM listings WHERE id = $1", [booking.listingId]);
    await notifications.onBookingPaid(seller.rows[0].seller_id, booking, provider);
  }
  return { result: "paid", booking };
}

// Admin sent the money back (outside the app) for a cancelled, paid stay.
export async function markRefunded(bookingId) {
  const updated = await query(
    "UPDATE bookings SET payment_status = $2 WHERE id = $1 AND payment_status = $3 RETURNING id",
    [bookingId, PAYMENT_STATUS.REFUNDED, PAYMENT_STATUS.REFUND_DUE],
  );
  const booking = await getBooking(bookingId); // 404 if missing
  if (updated.rowCount === 0) throw httpError(400, "This booking has no refund waiting");
  await notifications.onRefundSent(booking);
  return { booking };
}
