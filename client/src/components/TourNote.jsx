// Says once, above a group of listing cards, that their 3D tours are samples, so that it doesn't have to
// stand on every photo. Nothing at all when no home in the group has a sample tour.
// <TourNote homes={listingSummaries} className="mt-3" />
import Icon from "./Icon.jsx";

export default function TourNote({ homes = [], className = "" }) {
  const samples = homes.filter((home) => home.sampleTour);
  if (samples.length === 0) return null;
  const everyHome = homes.every((home) => home.hasTour);
  const everyTour = homes.every((home) => home.sampleTour || !home.hasTour);
  return (
    <p className={`flex items-start gap-2 text-muted ${className}`}>
      <Icon name="cube" className="mt-0.5 h-5 w-5 shrink-0" />
      <span>
        {everyHome ? "You can walk through every home in 3D." : "Homes marked 3D have a tour."}{" "}
        {everyTour ? "The tours are samples." : "Some of the tours are samples."}
      </span>
    </p>
  );
}
