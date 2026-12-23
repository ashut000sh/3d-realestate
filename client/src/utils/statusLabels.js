// What each status is called and which colour it has, the same on every page.
// tone: components/Badge.jsx. Bookings: use components/BookingStatus.jsx, it adds the payment.
import { BOOKING_STATUS, CLOSED_LABEL, LISTING_STATUS, SCAN_STATUS } from "@realestate/shared";

const LISTING_STATUS_META = {
  [LISTING_STATUS.LIVE]: { label: "Live", tone: "success" },
  [LISTING_STATUS.AWAITING_SCAN]: { label: "Waiting for scan", tone: "warning" },
  [LISTING_STATUS.DRAFT]: { label: "Draft", tone: "neutral" },
  [LISTING_STATUS.UNCONFIRMED]: { label: "Not confirmed", tone: "warning" },
  [LISTING_STATUS.PAUSED]: { label: "Paused", tone: "neutral" },
  [LISTING_STATUS.ARCHIVED]: { label: "Archived", tone: "neutral" },
};

// { label, tone } of a listing. A closed one is called "Sold" or "Rented", so the type counts too.
export const listingStatus = ({ status, type }) =>
  LISTING_STATUS_META[status] ?? { label: CLOSED_LABEL[type], tone: "neutral" };

export const SCAN_STATUS_META = {
  [SCAN_STATUS.PENDING]: { label: "Requested", tone: "warning" },
  [SCAN_STATUS.SCHEDULED]: { label: "Visit booked", tone: "info" },
  [SCAN_STATUS.SCANNED]: { label: "Scanned", tone: "primary" },
  [SCAN_STATUS.PUBLISHED]: { label: "Tour published", tone: "success" },
  [SCAN_STATUS.CANCELLED]: { label: "Cancelled", tone: "neutral" },
};

export const BOOKING_STATUS_META = {
  [BOOKING_STATUS.REQUESTED]: { label: "Waiting for the seller", tone: "warning" },
  [BOOKING_STATUS.CONFIRMED]: { label: "Confirmed", tone: "success" },
  [BOOKING_STATUS.DECLINED]: { label: "Declined", tone: "danger" },
  [BOOKING_STATUS.CANCELLED]: { label: "Cancelled", tone: "neutral" },
};
