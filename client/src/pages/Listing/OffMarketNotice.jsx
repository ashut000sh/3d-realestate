// Above the title of a home that can be opened by its link but is not in the search:
// nobody confirmed it, the seller paused it, or it is sold or rented.
// <OffMarketNotice listing={listing} className="..." />
import { CLOSED_LABEL, LISTING_STATUS } from "@realestate/shared";
import Notice from "../../components/Notice.jsx";
import { momentDay } from "../../utils/dates.js";

export default function OffMarketNotice({ listing, className = "" }) {
  const notice = {
    [LISTING_STATUS.UNCONFIRMED]: {
      tone: "warning",
      title: "Not confirmed as available",
      text: `${
        listing.lastConfirmedAt
          ? `The seller last confirmed this home on ${momentDay(listing.lastConfirmedAt)}.`
          : "The seller has not confirmed this home recently."
      } Bookings are paused until the seller confirms it again. You can contact the seller.`,
    },
    [LISTING_STATUS.PAUSED]: {
      tone: "info",
      title: "Paused by the seller",
      text: "This home is not accepting bookings at the moment.",
    },
    [LISTING_STATUS.CLOSED]: {
      tone: "info",
      title: CLOSED_LABEL[listing.type],
      text: "This home is no longer available.",
    },
  }[listing.status];
  if (!notice) return null;
  return (
    <Notice tone={notice.tone} title={notice.title} className={className}>
      {notice.text}
    </Notice>
  );
}
