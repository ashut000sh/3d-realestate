// The photo at the start of a row about a home: my listings, my bookings.
// <RowPhoto listing={{ coverImageUrl }} to="/listings/7" />
// The home's title stands beside it as a link, so this one stays out of the keyboard's way.
import { Link } from "react-router-dom";
import { mediaUrl } from "../utils/mediaUrl.js";
import Icon from "./Icon.jsx";
import Photo from "./Photo.jsx";

export default function RowPhoto({ listing, to, className = "" }) {
  const cover = mediaUrl(listing.coverImageUrl);
  return (
    <Link
      to={to}
      tabIndex={-1}
      aria-hidden="true"
      className={`group/photo block aspect-3/2 self-start overflow-hidden rounded-photo bg-subtle ${className}`}
    >
      {cover ? (
        <Photo
          src={cover}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 motion-safe:group-hover/photo:scale-[1.06]"
        />
      ) : (
        <span className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted">
          <Icon name="image" className="h-6 w-6" /> No photos yet
        </span>
      )}
    </Link>
  );
}
