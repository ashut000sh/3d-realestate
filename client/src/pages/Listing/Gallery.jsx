// The first screen of the Listing page: the first photo as large as the window, the words about the
// home on it, the way into the 3D tour and to all photos. Owner: M3.
// Phones: swipe for the next photo. A photo opens the full-screen viewer (PictureViewer).
// <Gallery listing={listing} tourLink="/tour/7" top={path and buttons} action={button}>title</Gallery>
// <GallerySkeleton id={7} cover={url} />   while the listing loads: the photo of the pressed card
import { ViewTransition, useState } from "react";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import { mediaUrl } from "../../utils/mediaUrl.js";
import PictureViewer from "./PictureViewer.jsx";

const FRAME =
  "cover-under-header relative isolate flex h-[88svh] max-h-[52rem] min-h-[34rem] flex-col justify-end overflow-clip bg-void text-white md:h-svh md:max-h-[64rem]";
const SHADE = (
  <span aria-hidden="true" className="home-shade pointer-events-none absolute inset-0 -z-10" />
);

// The photo of the pressed card grows into this place (ListingCard.jsx)
function FirstPhoto({ id, children }) {
  return (
    <ViewTransition name={`home-${id}`} share="home-photo" default="none">
      {children}
    </ViewTransition>
  );
}

export function GallerySkeleton({ id, cover }) {
  return (
    <div className={FRAME}>
      {cover && (
        <FirstPhoto id={id}>
          <img
            src={cover}
            alt=""
            className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_36%]"
          />
        </FirstPhoto>
      )}
      {SHADE}
      <div className="wide pb-8 lg:pb-12">
        <span className="block h-9 w-52 animate-pulse rounded-full bg-white/20" />
        <span className="mt-5 block h-14 w-4/5 max-w-2xl animate-pulse rounded-md bg-white/20" />
        <span className="mt-4 block h-6 w-56 animate-pulse rounded-sm bg-white/20" />
      </div>
    </div>
  );
}

export default function Gallery({ listing, tourLink, top, action, children }) {
  const { images, title } = listing;
  const [current, setCurrent] = useState(0); // phones: the photo in view
  const [open, setOpen] = useState(null); // index shown in the viewer, or null
  // The first photo gets the whole connection, the others follow once it is there
  const [firstDone, setFirstDone] = useState(false);
  const count = images?.length ?? 0;

  return (
    <section aria-label="Photos" className={FRAME}>
      {count === 0 ? (
        <div className="absolute inset-0 -z-10 flex flex-col items-center justify-center gap-2 text-white/75">
          <Icon name="image" className="h-10 w-10" />
          No photos yet
        </div>
      ) : (
        <ul
          onScroll={(e) =>
            setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
          }
          className="scroll-row absolute inset-0 -z-10 flex snap-x snap-mandatory overflow-x-auto! md:overflow-hidden!"
        >
          {images.map((url, i) => {
            const photo = (
              <Photo
                src={mediaUrl(url)}
                alt={i === 0 ? title : ""}
                fetchPriority={i === 0 ? "high" : "auto"}
                onLoad={() => setFirstDone(true)}
                onError={() => setFirstDone(true)}
                className="absolute inset-0 h-full w-full object-cover object-[50%_36%]"
              />
            );
            return (
              <li
                key={url}
                className={`relative h-full w-full shrink-0 snap-center ${i > 0 ? "md:hidden" : ""}`}
              >
                <button
                  type="button"
                  onClick={() => setOpen(i)}
                  aria-label={`Open photo ${i + 1} of ${count}`}
                  className="block h-full w-full cursor-zoom-in -outline-offset-8"
                >
                  {i === 0 ? <FirstPhoto id={listing.id}>{photo}</FirstPhoto> : firstDone && photo}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {SHADE}

      <div className="wide pointer-events-none absolute inset-x-0 top-header *:pointer-events-auto">
        {top}
      </div>
      {/* Between the links and buttons the photo underneath can be pressed and swiped */}
      <div className="wide pointer-events-none flex flex-wrap items-end justify-between gap-x-12 gap-y-6 pb-6 sm:pb-8 lg:pb-12 xl:flex-nowrap [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <div className="max-w-4xl min-w-0">{children}</div>
        <div className="flex shrink-0 items-end gap-3 max-md:w-full xl:flex-col">
          {count > 1 && (
            <ul className="flex gap-2 max-md:hidden lg:max-xl:hidden">
              {images.slice(1, 4).map(
                (url, i) =>
                  firstDone && (
                    <li key={url}>
                      <button
                        type="button"
                        onClick={() => setOpen(i + 1)}
                        aria-label={`Open photo ${i + 2} of ${count}`}
                        className="group/photo block h-24 w-32 overflow-hidden rounded-photo ring-2 ring-white/80 transition hover:ring-sun lg:h-28 lg:w-40"
                      >
                        <Photo
                          src={mediaUrl(url)}
                          alt=""
                          className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover/photo:scale-105"
                        />
                      </button>
                    </li>
                  ),
              )}
            </ul>
          )}
          <div className="flex items-center gap-2 max-md:w-full">
            {count > 0 && (
              <button
                type="button"
                onClick={() => setOpen(0)}
                className="flex h-14 items-center gap-2 rounded-md bg-void/70 px-6 font-semibold ring-1 ring-white/25 transition-colors ring-inset hover:bg-void max-md:hidden"
              >
                <Icon name="grid" /> {count === 1 ? "Enlarge the photo" : `All ${count} photos`}
              </button>
            )}
            {tourLink && (
              <Button to={tourLink} variant="sun" size="lg" className="max-md:flex-1">
                <Icon name="cube" /> Open 3D tour
              </Button>
            )}
            {action}
            {count > 1 && (
              <p
                className="ml-auto flex h-14 items-center rounded-md bg-void/70 px-4 font-medium tabular-nums ring-1 ring-white/25 ring-inset md:hidden"
                aria-live="polite"
              >
                {current + 1} of {count}
              </p>
            )}
          </div>
        </div>
      </div>

      {open !== null && (
        <PictureViewer
          name="Photo"
          title={`Photos of ${title}`}
          pictures={images.map((url, i) => ({
            src: mediaUrl(url),
            alt: `${title}, photo ${i + 1} of ${count}`,
          }))}
          start={open}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}
