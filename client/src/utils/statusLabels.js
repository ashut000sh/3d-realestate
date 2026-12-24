// What each status is called and which colour it has, the same on every page.
// tone: components/Badge.jsx. Bookings: use components/BookingStatus.jsx, it adds the payment.
import { BOOKING_STATUS, LISTING_STATUS, SCAN_STATUS } from "@realestate/shared";

export const LISTING_STATUS_META = {
  [LISTING_STATUS.LIVE]: { label: "Live", tone: "success" },
  [LISTING_STATUS.AWAITING_SCAN]: { label: "Waiting for scan", tone: "warning" },
  [LISTING_STATUS.DRAFT]: { label: "Draft", tone: "neutral" },
  [LISTING_STATUS.ARCHIVED]: { label: "Archived", tone: "neutral" },
};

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
