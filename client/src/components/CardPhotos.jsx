// The photos of a home on its card: swipe with a finger, or press the arrows that show under the mouse.
// Only the first photo loads with the page, the others when somebody touches the card or points at it.
// <CardPhotos photos={[url, ...]} to="/listings/7" state={{ cover }} name="home-7" onOpen={...} onMove={...} />
//   name: the first photo flies to the next page under this name (ViewTransition), undefined = it stays
//   onMove(index): another photo is shown; onBrowse(): an arrow was pressed
//
// Pressing a photo opens the home. That is the same link as the title, so it is hidden from the keyboard
// and from screen readers, like the arrows: they find all photos on the home's page.
import { ViewTransition, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "./Icon.jsx";
import Photo from "./Photo.jsx";

const PHOTO =
  "h-full w-full object-cover transition-transform duration-[1200ms] ease-soft motion-safe:group-hover/home:scale-[1.07]";
const ARROW =
  "absolute top-1/2 z-3 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-text opacity-0 shadow-soft transition group-hover/home:opacity-100 hover:bg-ink hover:text-on-ink pointer-fine:flex";

export default function CardPhotos({ photos, to, state, name, onOpen, onMove, onBrowse }) {
  const trackRef = useRef(null);
  const [at, setAt] = useState(0);
  const [near, setNear] = useState(false);
  const fetchRest = () => setNear(true);

  function handleScroll({ currentTarget: { scrollLeft, clientWidth } }) {
    const index = Math.round(scrollLeft / clientWidth);
    if (index === at) return;
    setAt(index);
    onMove(index);
  }
  function step(by) {
    const { current: track } = trackRef;
    fetchRest();
    onBrowse();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: (at + by) * track.clientWidth, behavior: calm ? "instant" : "smooth" });
  }

  const first = <Photo src={photos[0]} alt="" loading="lazy" draggable={false} className={PHOTO} />;
  return (
    <>
      <div
        ref={trackRef}
        tabIndex={-1} // browsers let the Tab key stop at everything that scrolls
        onScroll={handleScroll}
        onPointerEnter={fetchRest}
        onTouchStart={fetchRest}
        className="card-photos scroll-row absolute inset-0 z-1 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {photos.map((url, i) => (
          <Link
            key={url}
            to={to}
            state={state}
            onClick={onOpen}
            draggable={false}
            tabIndex={-1}
            aria-hidden="true"
            className="block h-full w-full shrink-0 snap-center snap-always overflow-hidden"
          >
            {i === 0 ? (
              <ViewTransition name={name} share="home-photo" default="none">
                {first}
              </ViewTransition>
            ) : (
              near && <Photo src={url} alt="" draggable={false} className={PHOTO} />
            )}
          </Link>
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <div aria-hidden="true">
            {at > 0 && (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => step(-1)}
                className={`left-3 ${ARROW}`}
              >
                <Icon name="chevronLeft" className="h-5 w-5" />
              </button>
            )}
            {at < photos.length - 1 && (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => step(1)}
                className={`right-3 ${ARROW}`}
              >
                <Icon name="chevronRight" className="h-5 w-5" />
              </button>
            )}
          </div>
          <div
            aria-hidden="true"
            className="card-dots pointer-events-none absolute bottom-4 left-1/2 z-3 flex -translate-x-1/2 gap-1.5 rounded-full bg-void/45 px-2 py-1.5 transition duration-500 ease-soft group-hover/home:-translate-y-16 pointer-fine:opacity-0 pointer-fine:group-hover/home:opacity-100"
          >
            {photos.map((url, i) => (
              <span
                key={url}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === at ? "w-4 bg-white" : "w-1.5 bg-white/60"}`}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}
