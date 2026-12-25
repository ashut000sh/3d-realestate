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
      className={`tour-dark absolute inset-0 z-40 overflow-hidden bg-void text-white transition duration-400 ${
        done ? "pointer-events-none scale-[1.03] opacity-0" : ""
      }`}
    >
      {listing && (
        <Photo
          src={mediaUrl(listing.coverImageUrl)}
          {...tourPreview(listing.tourUrl)}
          alt=""
          sizes="100vw"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full animate-approach object-cover"
        />
      )}
      <Link
        to={backTo}
        className="tour-panel group/back absolute top-2 left-edge-2 flex h-13 items-center gap-3 pr-5 pl-1.5 text-sm font-semibold sm:top-4 sm:left-edge-4 sm:h-14 sm:text-base"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-photo bg-white/12 transition-colors group-hover/back:bg-brass group-hover/back:text-ink sm:h-11 sm:w-11">
          <Icon name="arrowLeft" />
        </span>
        Back to the listing
      </Link>

      <div className="tour-panel absolute inset-x-2 bottom-edge-2 overflow-hidden p-5 sm:right-auto sm:bottom-edge-6 sm:left-edge-6 sm:w-[min(36rem,calc(100vw-3rem))] sm:rounded-hero sm:p-7">
        <div className="flex items-end justify-between gap-6">
          <div className="min-w-0">
            <p role="status" className="text-white/80">
              Loading the 3D tour
            </p>
            <h1 className="mt-1 min-h-9 text-3xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-4xl">
              {listing?.title}
            </h1>
          </div>
          {known && (
            <p
              aria-hidden="true"
              className="text-3xl font-semibold tracking-tight text-brass tabular-nums sm:text-4xl"
            >
              {progress}%
            </p>
          )}
        </div>
        <div
          role="progressbar"
          aria-label="Loading the 3D tour"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="mt-5 h-2 overflow-hidden rounded-full bg-white/20"
        >
          <div
            className={`h-full origin-left rounded-full bg-brass transition-transform duration-300 ${known ? "" : "animate-pulse"}`}
            style={{ transform: `scaleX(${known ? progress / 100 : 1})` }}
          />
        </div>
        {listing?.sampleTour && (
          <p className="mt-4 text-sm text-white/80">
            This is a sample tour made for demonstration. It is not a scan of a real property.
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
