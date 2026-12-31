// Property card used on Home, Search and Saved. Owner: M3.
// The photos fill the card (CardPhotos.jsx), the facts stand under them. Under the pointer the photo comes closer and
// "Step inside" rises. Homes with a 360° picture show the room itself then (RoomPeek.jsx).
// <ListingCard listing={listingSummary} />   (ListingSummary shape: docs/API.md)
// <ListingCard listing={listingSummary} large />   a wide picture, on computers title and price beside each other
// <ListingCardSkeleton />                     grey placeholder while loading, takes large too
// One row or grid has one kind of card: two kinds side by side make a page restless.
// Only the type of offer and the heart lie on the photo at rest. Which homes have a 3D tour is said
// once, above the cards (TourNote.jsx).
//
// The title is the link, and its click area covers the whole card (after:inset-0). The save button is
// not inside that link, because a button inside a link confuses screen readers. It comes after the
// title so that it lies on top, and so that the Tab key reaches the home first and "save" after it.
import { useState } from "react";
import { Link } from "react-router-dom";
import { LISTING_TYPE, formatAreaShort } from "@realestate/shared";
import CardPhotos from "./CardPhotos.jsx";
import Icon from "./Icon.jsx";
import { Skeleton } from "./Loader.jsx";
import Photo from "./Photo.jsx";
import RoomPeek from "./RoomPeek.jsx";
import SaveButton from "./SaveButton.jsx";
import { ROUTES, buildRoute } from "../constants/routes.js";
import { LISTING_TYPE_LABEL, priceParts } from "../utils/formatPrice.js";
import { mediaUrl } from "../utils/mediaUrl.js";
import { sampleTourExtras } from "../utils/sampleTours.js";

// Every type of offer has its own colour, here and on the map
export const TYPE_COLOR = {
  [LISTING_TYPE.SALE]: "bg-primary",
  [LISTING_TYPE.RENT]: "bg-brick",
  [LISTING_TYPE.SHORT_STAY]: "bg-dusk",
};

export function TypeLabel({ type, className = "" }) {
  return (
    <span
      className={`inline-flex h-8 items-center gap-2 rounded-full bg-surface px-3 text-sm font-semibold text-text ${className}`}
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${TYPE_COLOR[type]}`} />
      {LISTING_TYPE_LABEL[type] ?? type}
    </span>
  );
}

const FRAME = "relative overflow-hidden rounded-hero bg-subtle";
const shape = (large) => (large ? "aspect-4/3 sm:aspect-16/9" : "aspect-4/3");

export default function ListingCard({ listing, large = false }) {
  const cover = mediaUrl(listing.coverImageUrl);
  const { peek } = sampleTourExtras(listing.tourUrl);
  const { amount, period } = priceParts(listing.price, listing.type);
  // Only the pressed card lends its photo to the next page (names must be unique on a page)
  const [opening, setOpening] = useState(false);
  const [photo, setPhoto] = useState(0);
  // An arrow was pressed: no 360° view over the photos until the mouse has left the card
  const [browsing, setBrowsing] = useState(false);
  const link = { to: buildRoute(ROUTES.LISTING, { id: listing.id }), state: { cover } };

  return (
    <article
      onPointerLeave={() => setBrowsing(false)}
      className="group/home relative flex flex-col rounded-hero has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-primary"
    >
      <div className={`${FRAME} ${shape(large)}`}>
        {listing.photoUrls?.length > 0 ? (
          <CardPhotos
            {...link}
            photos={listing.photoUrls.map(mediaUrl)}
            name={opening && photo === 0 ? `home-${listing.id}` : undefined}
            onOpen={() => setOpening(true)}
            onMove={setPhoto}
            onBrowse={() => setBrowsing(true)}
          />
        ) : (
          <Photo src={null} alt="" className="h-full w-full" />
        )}
        {peek && <RoomPeek {...peek} paused={browsing || photo > 0} />}
        <div className="pointer-events-none absolute inset-x-4 top-4 z-3 flex items-start gap-2">
          <span className="chip">{LISTING_TYPE_LABEL[listing.type] ?? listing.type}</span>
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 bottom-4 left-4 z-3 flex h-14 translate-y-20 items-center justify-between rounded-card bg-sun pr-4 pl-5 font-semibold text-void transition-transform duration-500 ease-soft group-hover/home:translate-y-0 group-focus-within/home:translate-y-0 group-has-data-[peek=button]/home:translate-y-20"
        >
          {listing.hasTour ? "Step inside" : "See this home"}
          <Icon name="arrowRight" className="h-5 w-5" />
        </span>
      </div>
      <div
        className={`flex pt-5 ${large ? "items-start justify-between gap-6 max-lg:flex-col-reverse max-lg:justify-end max-lg:gap-1" : "flex-col-reverse justify-end gap-1"}`}
      >
        <div className="min-w-0">
          <h3
            className={`tracking-tight text-text ${large ? "text-xl font-semibold" : "text-lg font-medium"}`}
          >
            <Link
              {...link}
              onClick={() => setOpening(true)}
              className="line-clamp-2 outline-none after:absolute after:inset-0 after:rounded-hero"
            >
              {listing.title}
            </Link>
          </h3>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-muted tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="pin" className="h-4 w-4" />
              {listing.district}
            </span>
            {listing.bedrooms > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Icon name="bed" className="h-4 w-4" />
                {listing.bedrooms} <span className="sr-only">bedrooms</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Icon name="area" className="h-4 w-4" />
              {formatAreaShort(listing.areaSqft, listing.district)}
            </span>
            {listing.hasTour && (
              <span className="inline-flex items-center gap-1.5">
                <Icon name="cube" className="h-4 w-4" />
                3D <span className="sr-only">tour</span>
              </span>
            )}
          </p>
        </div>
        <p className="shrink-0 text-xl font-semibold tracking-tight text-text tabular-nums">
          {amount}
          {period && <span className="text-base font-normal text-muted">{period}</span>}
        </p>
      </div>
      <SaveButton listingId={listing.id} className="absolute top-3 right-3 z-3" />
    </article>
  );
}

export function ListingCardSkeleton({ large = false }) {
  return (
    <div aria-hidden="true">
      <Skeleton className={`rounded-hero! ${shape(large)}`} />
      <Skeleton className="mt-6 h-5 w-3/5" />
      <Skeleton className="mt-3 h-4 w-2/5" />
    </div>
  );
}
