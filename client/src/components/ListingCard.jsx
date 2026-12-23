// Property card used on Home, Search and Saved. Owner: M3.
// <ListingCard listing={listingSummary} />   (ListingSummary shape: docs/API.md)
// <ListingCardSkeleton />                     grey placeholder while loading
//
// The title is the link, and its click area covers the whole card (after:inset-0). The save button
// is not inside that link, because a button inside a link confuses screen readers. It comes last so
// that it lies on top, and so that the Tab key reaches the home first and "save" after it.
import { Link } from "react-router-dom";
import { formatAreaShort } from "@realestate/shared";
import { ROUTES, buildRoute } from "../constants/routes.js";
import { LISTING_TYPE_LABEL, priceParts } from "../utils/formatPrice.js";
import { mediaUrl } from "../utils/mediaUrl.js";
import Icon from "./Icon.jsx";
import { Skeleton } from "./Loader.jsx";
import Photo from "./Photo.jsx";
import SaveButton from "./SaveButton.jsx";

// Small label on the photo
const LABEL = "absolute left-3 flex h-6 items-center gap-1 rounded-md px-2 text-xs font-semibold";

export default function ListingCard({ listing }) {
  const cover = mediaUrl(listing.coverImageUrl);
  const { amount, period } = priceParts(listing.price, listing.type);

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface transition-colors has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary has-[a:hover]:border-control">
      <div className="relative aspect-3/2 shrink-0 overflow-hidden bg-subtle">
        {cover ? (
          <Photo
            src={cover}
            alt={listing.title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted">
            <Icon name="image" className="h-8 w-8" />
            No photo yet
          </div>
        )}
        <span className={`${LABEL} top-3 bg-surface text-text`}>
          {LISTING_TYPE_LABEL[listing.type] ?? listing.type}
        </span>
        {listing.hasTour && (
          <span className={`${LABEL} bottom-3 bg-primary text-white`}>
            <Icon name="cube" className="h-4 w-4" />{" "}
            {listing.sampleTour ? "Sample tour" : "3D tour"}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xl font-semibold text-text tabular-nums">
          {amount}
          {period && <span className="text-sm font-normal text-muted">{period}</span>}
        </p>
        <h3 className="mt-1 line-clamp-2 font-medium text-text">
          <Link
            to={buildRoute(ROUTES.LISTING, { id: listing.id })}
            className="underline-offset-4 outline-none after:absolute after:inset-0 hover:underline"
          >
            {listing.title}
          </Link>
        </h3>
        <p className="mt-2 flex items-center gap-2 text-sm text-muted">
          <Icon name="pin" className="h-4 w-4" /> {listing.district}
        </p>
        {listing.sellerVerified && (
          <p className="mt-1 flex items-center gap-2 text-sm font-medium text-success">
            <Icon name="shieldCheck" className="h-4 w-4" /> Verified seller
          </p>
        )}
        {/* mt-auto: the facts stay at the bottom, level across a row of cards */}
        <div className="mt-auto pt-4">
          <ul className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3 text-sm tabular-nums">
            {listing.bedrooms > 0 && (
              <li className="flex items-center gap-2">
                <Icon name="bed" className="h-4 w-4 text-muted" />
                {listing.bedrooms} {listing.bedrooms === 1 ? "bedroom" : "bedrooms"}
              </li>
            )}
            <li className="flex items-center gap-2">
              <Icon name="area" className="h-4 w-4 text-muted" />
              {formatAreaShort(listing.areaSqft, listing.district)}
            </li>
          </ul>
        </div>
      </div>

      <SaveButton listingId={listing.id} className="absolute top-2 right-2" />
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <Skeleton className="aspect-3/2 rounded-none" />
      <div className="p-4">
        <Skeleton className="my-1 h-5 w-2/3" />
        <Skeleton className="mt-3 h-4 w-full" />
        <Skeleton className="mt-3 h-4 w-1/3" />
        <div className="mt-5 border-t border-border pt-3.5">
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
    </div>
  );
}
