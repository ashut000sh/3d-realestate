// Top of a tour: back to the listing on the left, share and book on the right.
// <TourHeader listing={listing} backTo="/listings/7" time="evening" />   time: goes into the shared link
import { Link } from "react-router-dom";
import { LISTING_STATUS } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import ShareButton from "../../components/ShareButton.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useBackTo } from "../../hooks/useGoBack.js";
import { bookLabel } from "../../utils/bookLabel.js";
import { formatPrice } from "../../utils/formatPrice.js";
import { shareLink, shareText } from "../../utils/shareLink.js";

export default function TourHeader({ listing, backTo, time }) {
  const price = formatPrice(listing.price, listing.type);
  return (
    <header className="tour-ui pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 pt-2 pr-edge-2 pl-edge-2 sm:pt-4 sm:pr-edge-4 sm:pl-edge-4">
      <Link
        {...useBackTo(backTo)}
        aria-label={`Back to ${listing.title}`}
        className="tour-panel group/back pointer-events-auto flex h-13 min-w-0 items-center gap-3 pr-4 pl-1.5 sm:h-14"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-photo bg-white/12 transition-colors group-hover/back:bg-brass group-hover/back:text-ink sm:h-11 sm:w-11">
          <Icon name="arrowLeft" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold sm:text-base">{listing.title}</span>
          <span className="block truncate text-xs text-muted">
            {price}
            <span className="max-sm:hidden">, {listing.district}</span>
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
            <Button
              to={buildRoute(ROUTES.BOOKING, { id: listing.id })}
              variant="sun"
              className="h-13! rounded-card! px-5 shadow-lift sm:h-14!"
            >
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
