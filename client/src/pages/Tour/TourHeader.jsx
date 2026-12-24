// Top of a tour: back to the listing on the left, share and book on the right.
// <TourHeader listing={listing} backTo="/listings/7" time="evening" />   time: goes into the shared link
import { Link } from "react-router-dom";
import { LISTING_STATUS } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import ShareButton from "../../components/ShareButton.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { bookLabel } from "../../utils/bookLabel.js";
import { formatPrice } from "../../utils/formatPrice.js";
import { shareLink, shareText } from "../../utils/shareLink.js";

export default function TourHeader({ listing, backTo, time }) {
  const price = formatPrice(listing.price, listing.type);
  return (
    <header className="tour-ui pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 pt-2 pr-edge-2 pl-edge-2 sm:pt-4 sm:pr-edge-4 sm:pl-edge-4">
      <Link
        to={backTo}
        aria-label={`Back to ${listing.title}`}
        className="tour-panel pointer-events-auto flex h-11 min-w-0 items-center gap-2 pr-3 pl-2 transition-colors hover:bg-subtle"
      >
        <Icon name="arrowLeft" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{listing.title}</span>
          <span className="block truncate text-xs text-muted">
            {price}
            <span className="max-sm:hidden">, {listing.district}</span>
            {listing.sampleTour && ", sample tour"}
          </span>
        </span>
      </Link>
      <div className="pointer-events-auto flex shrink-0 gap-2">
        {listing.status === LISTING_STATUS.LIVE && (
          <>
            <ShareButton
              variant="tour"
              url={shareLink(listing.id, { tour: true, time })}
              text={shareText(listing)}
              title={`3D tour of ${listing.title}`}
            />
            <Button to={buildRoute(ROUTES.BOOKING, { id: listing.id })} className="h-11! px-5">
              <span aria-hidden="true" className="sm:hidden">
                Book
              </span>
              <span className="max-sm:sr-only">{bookLabel(listing)}</span>
            </Button>
          </>
        )}
      </div>
    </header>
  );
}
