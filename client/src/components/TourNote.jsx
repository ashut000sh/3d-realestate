// Says once, above a group of listing cards, which homes have a 3D tour, so that it doesn't have to
// stand on every photo. Nothing at all when no home in the group has a tour.
// <TourNote homes={listingSummaries} className="mt-3" />
import Icon from "./Icon.jsx";

export default function TourNote({ homes = [], className = "" }) {
  if (!homes.some((home) => home.hasTour)) return null;
  const everyHome = homes.every((home) => home.hasTour);
  return (
    <p className={`flex items-start gap-2 text-muted ${className}`}>
      <Icon name="cube" className="mt-0.5 h-5 w-5 shrink-0" />
      <span>
        {everyHome ? "You can walk through every home in 3D." : "Homes marked 3D have a tour."}
      </span>
    </p>
  );
}
