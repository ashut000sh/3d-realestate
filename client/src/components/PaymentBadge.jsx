// Payment state of a short stay, as a small badge. Viewings (no paymentStatus) show nothing.
// <PaymentBadge booking={booking} />            guest wording
// <PaymentBadge booking={booking} forHost />    host wording ("Waiting for payment")
import { BOOKING_STATUS, PAYMENT_STATUS } from "@realestate/shared";
import Badge from "./Badge.jsx";

export default function PaymentBadge({ booking, forHost = false }) {
  const { paymentStatus, status } = booking;
  if (!paymentStatus) return null;
  if (paymentStatus === PAYMENT_STATUS.UNPAID) {
    // Only worth saying once the host has confirmed (before that nobody can pay)
    if (status !== BOOKING_STATUS.CONFIRMED) return null;
    return (
      <Badge tone="warning" dot>
        {forHost ? "Waiting for payment" : "Payment needed"}
      </Badge>
    );
  }
  const meta = {
    [PAYMENT_STATUS.PAID]: { label: "Paid", tone: "success" },
    [PAYMENT_STATUS.REFUND_DUE]: { label: "Refund on the way", tone: "info" },
    [PAYMENT_STATUS.REFUNDED]: { label: "Refunded", tone: "neutral" },
  }[paymentStatus];
  return meta ? (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  ) : null;
}
