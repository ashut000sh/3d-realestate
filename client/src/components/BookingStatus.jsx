// Where a booking stands, and its payment if it is a paid stay (viewings are free).
// <BookingStatus booking={booking} />            for the guest and the Aawas team
// <BookingStatus booking={booking} forHost />    for the seller: "Waiting for you"
import { BOOKING_STATUS, PAYMENT_STATUS } from "@realestate/shared";
import { BOOKING_STATUS_META } from "../utils/statusLabels.js";
import Badge from "./Badge.jsx";

const PAYMENT_META = {
  [PAYMENT_STATUS.UNPAID]: { label: "Not paid yet", tone: "warning" },
  [PAYMENT_STATUS.PAID]: { label: "Paid", tone: "success" },
  [PAYMENT_STATUS.REFUND_DUE]: { label: "Refund due", tone: "warning" },
  [PAYMENT_STATUS.REFUNDED]: { label: "Refunded", tone: "neutral" },
};

export default function BookingStatus({ booking, forHost = false }) {
  const { status, paymentStatus } = booking;
  const { label, tone } = BOOKING_STATUS_META[status];
  // Nobody can pay before the seller has confirmed, so only then is "not paid" worth saying
  const hasPayment = paymentStatus !== PAYMENT_STATUS.UNPAID || status === BOOKING_STATUS.CONFIRMED;
  const payment = hasPayment && PAYMENT_META[paymentStatus];

  return (
    <span className="inline-flex flex-wrap gap-2">
      <Badge tone={tone}>
        {forHost && status === BOOKING_STATUS.REQUESTED ? "Waiting for you" : label}
      </Badge>
      {payment && <Badge tone={payment.tone}>{payment.label}</Badge>}
    </span>
  );
}
