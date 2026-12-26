// What the home has, as quiet tiles with a thin icon. The first 11, the others after a press.
// Nothing shows when the seller has not said. <Amenities listing={listing} className="..." />
import { useState } from "react";
import Icon from "../../components/Icon.jsx";
import { amenityTiles } from "../../utils/amenities.js";

const PLACES = 12; // fills whole rows of 3, 4 and 6 tiles

export default function Amenities({ listing, className = "" }) {
  const [all, setAll] = useState(false);
  const tiles = amenityTiles(listing);
  if (tiles.length === 0) return null;
  const folds = tiles.length > PLACES;
  const shown = folds && !all ? tiles.slice(0, PLACES - 1) : tiles;

  return (
    <section id="amenities" aria-labelledby="amenities-title" className={className}>
      <h2 id="amenities-title" className="page-title-sm">
        Amenities
      </h2>
      <ul className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 xl:grid-cols-6">
        {shown.map(({ key, icon, label }) => (
          <li
            key={key}
            className="flex min-h-28 flex-col items-center justify-center gap-3 rounded-card bg-subtle px-2 py-4 text-center"
          >
            <Icon name={icon} className="h-7 w-7 text-primary" />
            <span className="text-sm leading-tight font-medium text-balance">{label}</span>
          </li>
        ))}
        {folds && (
          <li key="more">
            <button
              type="button"
              onClick={() => setAll(!all)}
              aria-expanded={all}
              className="flex h-full min-h-28 w-full flex-col items-center justify-center gap-3 rounded-card px-2 py-4 text-sm font-medium ring-1 ring-ink/12 transition-colors ring-inset hover:bg-subtle"
            >
              <Icon
                name="chevronDown"
                className={`h-7 w-7 text-muted transition-transform ${all ? "rotate-180" : ""}`}
              />
              {all ? "Show fewer" : `See ${tiles.length - shown.length} more`}
            </button>
          </li>
        )}
      </ul>
    </section>
  );
}
