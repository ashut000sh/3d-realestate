// The photos at the top of the Listing page, from one edge of the screen to the other. Owner: M3.
// Computers: one large photo with two beside it. Phones: one photo, swipe for the next.
// Nothing stands on the photos: the counter and the buttons are in the row below them.
// A photo opens the full-screen viewer (PictureViewer).
// <Gallery images={listing.images} title={listing.title}>more buttons for the row</Gallery>
import { useState } from "react";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import { mediaUrl } from "../../utils/mediaUrl.js";
import PictureViewer from "./PictureViewer.jsx";

// As high as leaves room for the title, the price and "Book a viewing" on the first screen
export const GALLERY_HEIGHT = "aspect-4/3 md:aspect-auto md:h-[clamp(22rem,100svh-25rem,44rem)]";

const GRID = {
  1: "",
  2: "md:grid md:grid-cols-2",
  3: "md:grid md:grid-cols-[2fr_1fr] md:grid-rows-2",
};

export default function Gallery({ images, title, start, children }) {
  const [current, setCurrent] = useState(0); // phones: the photo in view
  const [open, setOpen] = useState(null); // index shown in the viewer, or null
  // The first photo gets the whole connection, the others follow once it is there
  const [firstDone, setFirstDone] = useState(false);
  const count = images?.length ?? 0;

  return (
    <section aria-label="Photos">
      {count === 0 ? (
        <div
          className={`flex w-full flex-col items-center justify-center gap-2 bg-subtle text-muted ${GALLERY_HEIGHT}`}
        >
          <Icon name="image" className="h-8 w-8" />
          No photos yet
        </div>
      ) : (
        <ul
          onScroll={(e) =>
            setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
          }
          className={`scroll-row flex snap-x snap-mandatory gap-1 overflow-x-auto bg-surface md:overflow-hidden ${GALLERY_HEIGHT} ${GRID[Math.min(count, 3)]}`}
        >
          {images.map((url, i) => (
            <li
              key={url}
              className={`group/photo relative h-full w-full shrink-0 snap-center overflow-hidden bg-subtle md:h-auto md:min-h-0 ${
                i === 0 && count > 2 ? "md:row-span-2" : ""
              } ${i > 2 ? "md:hidden" : ""}`}
            >
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`Open photo ${i + 1} of ${count}`}
                className="block h-full w-full cursor-zoom-in -outline-offset-4"
              >
                {(i === 0 || firstDone) && (
                  <Photo
                    src={mediaUrl(url)}
                    alt={i === 0 ? title : ""}
                    fetchPriority={i === 0 ? "high" : "auto"}
                    onLoad={() => setFirstDone(true)}
                    onError={() => setFirstDone(true)}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-400 md:motion-safe:group-hover/photo:scale-[1.02]"
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="wrap flex flex-wrap items-center gap-x-4 py-2 lg:py-3">
        <div className="max-md:order-last max-md:w-full">{start}</div>
        {count > 1 && (
          <p className="text-sm font-medium tabular-nums md:hidden" aria-live="polite">
            {current + 1} of {count}
          </p>
        )}
        <div className="-mr-3 ml-auto flex items-center">
          {count > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOpen(0)}
              className="px-3 max-md:hidden"
            >
              <Icon name="grid" /> {count === 1 ? "Enlarge the photo" : `All ${count} photos`}
            </Button>
          )}
          {children}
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
