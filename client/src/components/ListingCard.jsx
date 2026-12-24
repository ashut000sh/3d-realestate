// Property card used on Home, Search and Saved. Owner: M3.
// <ListingCard listing={listingSummary} />   (ListingSummary shape: docs/API.md)
// <ListingCard listing={listingSummary} large />   two in a row: the chosen homes on the home page
// <ListingCardSkeleton />                     grey placeholder while loading
//
// The photo leads: nothing stands on it and the card has no frame. The title is the link, and its
// click area covers the whole card (after:inset-0). The save button is not inside that link, because
// a button inside a link confuses screen readers. It comes after the title so that it lies on top,
// and so that the Tab key reaches the home first and "save" after it.
import { Link } from "react-router-dom";
import { formatAreaShort } from "@realestate/shared";
import { ROUTES, buildRoute } from "../constants/routes.js";
import { LISTING_TYPE_LABEL, priceParts } from "../utils/formatPrice.js";
import { mediaUrl } from "../utils/mediaUrl.js";
import Icon from "./Icon.jsx";
import { Skeleton } from "./Loader.jsx";
import Photo from "./Photo.jsx";
import SaveButton from "./SaveButton.jsx";

export default function ListingCard({ listing, large = false }) {
  const cover = mediaUrl(listing.coverImageUrl);
  const { amount, period } = priceParts(listing.price, listing.type);

  return (
    <article className="group/card relative flex h-full flex-col rounded-md has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-primary">
      <div className="aspect-4/3 shrink-0 overflow-hidden rounded-md bg-subtle">
        {cover ? (
          <Photo
            src={cover}
            alt={listing.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-400 motion-safe:group-hover/card:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted">
            <Icon name="image" className="h-8 w-8" />
            No photo yet
          </div>
        )}
      </div>

      {/* The heart is level with the first line */}
      <div className="mt-4 flex items-start justify-between gap-2">
        <div className="min-w-0 pt-1">
          <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
            {LISTING_TYPE_LABEL[listing.type] ?? listing.type} in {listing.district}
            {listing.sellerVerified && (
              <span className="flex items-center gap-1 text-success">
                <Icon name="shieldCheck" className="h-4 w-4" /> Verified seller
              </span>
            )}
          </p>
          <h3
            className={`mt-1 line-clamp-2 font-medium tracking-tight text-text ${large ? "text-xl lg:text-2xl" : "text-lg"}`}
          >
            <Link
              to={buildRoute(ROUTES.LISTING, { id: listing.id })}
              className="outline-none after:absolute after:inset-0"
            >
              {listing.title}
            </Link>
          </h3>
        </div>
        <SaveButton
          listingId={listing.id}
          variant="plain"
          className="relative -mt-2 -mr-3 shrink-0"
        />
      </div>

      {/* mt-auto: price and facts stay at the bottom, level across a row of cards */}
      <div className="mt-auto pt-3">
        <p className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span
            className={`font-semibold tabular-nums ${large ? "text-xl lg:text-2xl" : "text-xl"}`}
          >
            {amount}
            {period && <span className="text-base font-normal text-muted">{period}</span>}
          </span>
          {listing.hasTour && (
            <span className="flex items-center gap-1.5 text-sm font-medium text-primary">
              <Icon name="cube" className="h-4 w-4" />
              {listing.sampleTour ? "Sample tour" : "3D tour"}
            </span>
          )}
        </p>
        <p className="mt-4 flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-border pt-4 text-sm text-muted tabular-nums">
          {listing.bedrooms > 0 && (
            <span>
              {listing.bedrooms} {listing.bedrooms === 1 ? "bedroom" : "bedrooms"}
            </span>
          )}
          <span>{formatAreaShort(listing.areaSqft, listing.district)}</span>
        </p>
      </div>
    </article>
  );
}

// The same lines at the same heights as the card, so that nothing jumps when the homes arrive
export function ListingCardSkeleton({ large = false }) {
  const line = large ? "h-5 lg:h-6" : "h-5";
  return (
    <div aria-hidden="true">
      <Skeleton className="aspect-4/3" />
      <div className="pt-5">
        <Skeleton className="my-0.5 h-4 w-2/5" />
        <Skeleton className={`mt-2.5 mb-1 w-4/5 ${line}`} />
        <Skeleton className={`mt-4 mb-1 w-1/2 ${line}`} />
        <div className="mt-4 flex justify-between border-t border-border pt-4">
          <Skeleton className="my-0.5 h-4 w-1/4" />
          <Skeleton className="my-0.5 h-4 w-1/3" />
        </div>
      </div>
    </div>
  );
}
