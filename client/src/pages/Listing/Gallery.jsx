// Photo gallery for the Listing page. Owner: M3.
// Big screens: one large photo and two smaller ones. Phones: one photo with arrows.
// Clicking a photo opens a full-screen viewer with arrows, a "2 of 3" counter and small pictures.
// <Gallery images={listing.images} title={listing.title} action={<Button>Open 3D tour</Button>} />
// action: shown on the photos on big screens, beside "Show all photos"
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import { useModal } from "../../hooks/useModal.js";
import { mediaUrl } from "../../utils/mediaUrl.js";

const VIEWER_BUTTON =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-white transition-colors hover:bg-white/15";
const PHOTO_BUTTON =
  "absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md border border-border bg-surface";

function Viewer({ images, title, start, onClose }) {
  const [index, setIndex] = useState(start);
  const ref = useModal(onClose);
  const go = (step) => setIndex((i) => (i + step + images.length) % images.length);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // go only uses the setter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      ref={ref}
      tabIndex={-1}
      className="fixed inset-0 z-[2000] flex animate-fade-in flex-col bg-ink pr-safe-r pb-safe-b pl-safe-l text-white outline-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Photos of ${title}`}
    >
      <div className="flex items-center justify-between gap-4 py-2 pr-2 pl-4 sm:pl-6">
        <p className="font-medium tabular-nums" aria-live="polite">
          Photo {index + 1} of {images.length}
        </p>
        <button type="button" onClick={onClose} className={VIEWER_BUTTON} aria-label="Close photos">
          <Icon name="x" className="h-6 w-6" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center gap-1 px-1 sm:gap-4 sm:px-6">
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous photo"
            className={VIEWER_BUTTON}
          >
            <Icon name="chevronLeft" className="h-6 w-6" />
          </button>
        )}
        <Photo
          key={index}
          src={mediaUrl(images[index])}
          alt={`${title}, photo ${index + 1} of ${images.length}`}
          className="max-h-full min-w-0 flex-1 object-contain"
        />
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next photo"
            className={VIEWER_BUTTON}
          >
            <Icon name="chevronRight" className="h-6 w-6" />
          </button>
        )}
      </div>
      <div className="flex justify-center gap-2 overflow-x-auto p-4">
        {images.map((url, i) => (
          <button
            key={url}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show photo ${i + 1}`}
            aria-current={i === index ? "true" : undefined}
            className={`h-14 w-20 shrink-0 overflow-hidden rounded-md border-2 transition-opacity ${
              i === index ? "border-white" : "border-transparent opacity-60 hover:opacity-100"
            }`}
          >
            <Photo src={mediaUrl(url)} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}

export default function Gallery({ images, title, action }) {
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState(null); // index shown in the viewer, or null

  if (!images || images.length === 0) {
    return (
      <div className="flex aspect-video max-h-96 w-full flex-col items-center justify-center gap-2 rounded-card border border-border bg-subtle text-muted">
        <Icon name="image" className="h-8 w-8" />
        No photos yet
      </div>
    );
  }

  const index = Math.min(current, images.length - 1);
  const go = (step) => setCurrent((index + step + images.length) % images.length);

  return (
    <>
      {/* Phones: one photo with arrows */}
      <div className="relative aspect-4/3 overflow-hidden rounded-card bg-subtle md:hidden">
        <button
          type="button"
          className="h-full w-full -outline-offset-2"
          onClick={() => setOpen(index)}
          aria-label="Open the photos"
        >
          <Photo
            src={mediaUrl(images[index])}
            alt={`${title}, photo ${index + 1} of ${images.length}`}
            className="h-full w-full object-cover"
          />
        </button>
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className={`${PHOTO_BUTTON} left-2`}
            >
              <Icon name="chevronLeft" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className={`${PHOTO_BUTTON} right-2`}
            >
              <Icon name="chevronRight" />
            </button>
            <span className="absolute right-2 bottom-2 rounded-md bg-ink px-2 py-1 text-sm font-medium text-white tabular-nums">
              {index + 1} of {images.length}
            </span>
          </>
        )}
      </div>

      {/* Bigger screens: up to three photos side by side */}
      <div className="relative overflow-hidden rounded-card max-md:hidden">
        <div
          className={`grid h-96 gap-2 lg:h-[28.75rem] ${images.length > 1 ? "grid-cols-[2fr_1fr]" : ""} ${images.length > 2 ? "grid-rows-2" : ""}`}
        >
          {images.slice(0, 3).map((url, i) => (
            <button
              key={url}
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`Open photo ${i + 1}`}
              className={`relative min-h-0 bg-subtle -outline-offset-2 ${i === 0 && images.length > 2 ? "row-span-2" : ""}`}
            >
              <Photo
                src={mediaUrl(url)}
                alt={i === 0 ? title : ""}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
        <div className="absolute right-4 bottom-4 flex gap-2">
          {action}
          <Button variant="secondary" onClick={() => setOpen(0)}>
            <Icon name="grid" />
            {images.length === 1 ? "Enlarge the photo" : `Show all ${images.length} photos`}
          </Button>
        </div>
      </div>

      {open !== null && (
        <Viewer images={images} title={title} start={open} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
