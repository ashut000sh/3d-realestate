// One home in the list beside the map: a small photo, the title and the price.
// active: its price tag on the map is pointed at. onActive(id or null): this row is pointed at.
import { Link } from "react-router-dom";
import { formatAreaShort } from "@realestate/shared";
import Icon from "../../components/Icon.jsx";
import { TYPE_COLOR } from "../../components/ListingCard.jsx";
import Photo from "../../components/Photo.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { LISTING_TYPE_LABEL, priceParts } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";

export default function ResultRow({ listing, active, onActive }) {
  const { amount, period } = priceParts(listing.price, listing.type);
  return (
    <Link
      to={buildRoute(ROUTES.LISTING, { id: listing.id })}
      onMouseEnter={() => onActive(listing.id)}
      onMouseLeave={() => onActive(null)}
      onFocus={() => onActive(listing.id)}
      onBlur={() => onActive(null)}
      className={`flex gap-4 rounded-card bg-surface p-1.5 pr-4 ring-1 transition ${
        active ? "shadow-raise ring-2 ring-primary" : "shadow-soft ring-ink/5"
      }`}
    >
      <Photo
        src={mediaUrl(listing.coverImageUrl)}
        alt=""
        loading="lazy"
        className="aspect-square h-28 shrink-0 self-start rounded-photo object-cover"
      />
      <span className="flex min-w-0 flex-1 flex-col justify-center py-1">
        <span className="flex items-center gap-2 truncate text-sm text-muted">
          <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${TYPE_COLOR[listing.type]}`}
          />
          {LISTING_TYPE_LABEL[listing.type] ?? listing.type} in {listing.district}
        </span>
        <span className="mt-0.5 block text-lg font-semibold tracking-tight text-ink tabular-nums">
          {amount}
          {period && <span className="text-sm font-normal text-muted">{period}</span>}
        </span>
        <span className="line-clamp-1 font-medium">{listing.title}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted tabular-nums">
          {formatAreaShort(listing.areaSqft, listing.district)}
          {listing.hasTour && (
            <span className="flex items-center gap-1 text-primary">
              <Icon name="cube" className="h-4 w-4" />
              {listing.sampleTour ? "Sample tour" : "3D tour"}
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}
