// One home in the list beside the map: a small photo, the title and the price.
// active: its price tag on the map is pointed at. onActive(id or null): this row is pointed at.
import { Link } from "react-router-dom";
import { formatAreaShort } from "@realestate/shared";
import Icon from "../../components/Icon.jsx";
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
      className={`flex gap-4 border-l-2 py-4 pr-2 pl-3 transition-colors -outline-offset-2 ${
        active ? "border-primary bg-subtle" : "border-transparent"
      }`}
    >
      <Photo
        src={mediaUrl(listing.coverImageUrl)}
        alt=""
        loading="lazy"
        className="aspect-4/3 h-20 shrink-0 self-start rounded-md object-cover"
      />
      <span className="min-w-0">
        <span className="block truncate text-sm text-muted">
          {LISTING_TYPE_LABEL[listing.type] ?? listing.type} in {listing.district}
        </span>
        <span className="line-clamp-2 leading-5 font-medium tracking-tight">{listing.title}</span>
        <span className="mt-1 block font-semibold tabular-nums">
          {amount}
          {period && <span className="text-sm font-normal text-muted">{period}</span>}
        </span>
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
