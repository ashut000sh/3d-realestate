// The full screens around a tour: while it loads, and when there is nothing to show.
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import ResultCard from "../../components/ResultCard.jsx";
import { mediaUrl } from "../../utils/mediaUrl.js";
import { tourPreview } from "../../utils/tourPictures.js";

// A picture of the tour over the whole screen; below it the title and how much has arrived.
// <TourLoading listing={listing} backTo="/listings/7" progress={45} done={ready} onGone={...} />
// listing: null until it is known. progress: left out = unknown.
// done: it fades away and then calls onGone, so the tour appears from behind the picture.
export function TourLoading({ listing, backTo, progress, done = false, onGone }) {
  const known = progress !== undefined;
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });
  // A timer and not the end of the fade: with reduced motion there is no fade
  useEffect(() => {
    if (!done) return undefined;
    const timer = setTimeout(() => gone.current(), 450);
    return () => clearTimeout(timer);
  }, [done]);
  return (
    <div
      className={`absolute inset-0 z-40 flex flex-col bg-ink text-white transition-opacity duration-400 ${
        done ? "pointer-events-none opacity-0" : ""
      }`}
    >
      <div className="relative min-h-0 flex-1">
        {listing && (
          <Photo
            src={mediaUrl(listing.coverImageUrl)}
            {...tourPreview(listing.tourUrl)}
            alt=""
            sizes="100vw"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full animate-fade-in object-cover"
          />
        )}
        <Link
          to={backTo}
          className="tour-panel absolute top-2 left-edge-2 flex h-11 items-center gap-2 pr-4 pl-3 text-sm font-semibold transition-colors hover:bg-subtle sm:top-4 sm:left-edge-4"
        >
          <Icon name="arrowLeft" /> Back to the listing
        </Link>
      </div>

      <div
        role="progressbar"
        aria-label="Loading the 3D tour"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="h-1 overflow-hidden bg-white/20"
      >
        <div
          className={`h-full origin-left bg-white transition-transform duration-300 ${known ? "" : "animate-pulse"}`}
          style={{ transform: `scaleX(${known ? progress / 100 : 1})` }}
        />
      </div>

      <div className="wrap flex min-h-44 items-start justify-between gap-8 pt-6 pb-edge-8 sm:pt-8">
        <div className="min-w-0">
          <p role="status" className="text-white/80">
            Loading the 3D tour
          </p>
          <h1 className="mt-1 page-title-sm text-white">{listing?.title}</h1>
          {listing?.sampleTour && (
            <p className="mt-3 text-sm text-white/80">
              This is a sample tour made for demonstration. It is not a scan of a real property.
            </p>
          )}
        </div>
        {known && (
          <p aria-hidden="true" className="text-3xl font-medium tabular-nums sm:text-4xl">
            {progress}%
          </p>
        )}
      </div>
    </div>
  );
}

// No tour yet, a wrong link, or a file that can't be opened
export function TourProblem({ icon = "alert", title, text, action }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-4">
      <ResultCard icon={icon} title={title} text={text} actions={action} />
    </main>
  );
}
