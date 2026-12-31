// Pictures over the whole screen: the listing's photos and its floor plans.
// Arrows (also on the keyboard) go from one to the next. "Zoom in", or a click on the picture, shows
// it twice as large; then drag it, scroll it or use the arrow keys to look around.
// <PictureViewer pictures={[{ src, alt, label }]} name="Photo" title="Photos of ..." start={0} onClose={close} />
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import { useModal } from "../../hooks/useModal.js";

const BUTTON =
  "flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-white/10 text-white transition-colors hover:bg-white/25";
const DRAG_START = 4; // pixels: less than this is a click

export default function PictureViewer({ pictures, name, title, start, onClose }) {
  const [index, setIndex] = useState(start);
  const [zoom, setZoom] = useState(null); // null, or the point to look at: { x, y } from 0 to 1
  const ref = useModal(onClose);
  const picture = pictures[index];
  const many = pictures.length > 1;

  const show = (i) => {
    setZoom(null);
    setIndex(i);
  };
  const go = (step) => show((index + step + pictures.length) % pictures.length);

  useEffect(() => {
    const onKey = (event) => {
      if (zoom || !many) return; // the arrow keys move the enlarged picture then
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const step = (by, className) => (
    <button
      type="button"
      onClick={() => go(by)}
      aria-label={`${by < 0 ? "Previous" : "Next"} ${name.toLowerCase()}`}
      className={`${BUTTON} w-11 ${className}`}
    >
      <Icon name={by < 0 ? "chevronLeft" : "chevronRight"} className="h-6 w-6" />
    </button>
  );

  return createPortal(
    <div
      ref={ref}
      tabIndex={-1}
      className="fixed inset-0 z-[2000] flex animate-fade-in flex-col bg-night pr-safe-r pb-safe-b pl-safe-l text-white outline-none"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex items-center gap-2 py-3 pr-3 pl-4 sm:px-6 sm:py-4">
        <p className="mr-auto min-w-0 truncate text-lg font-medium tabular-nums" aria-live="polite">
          {picture.label ?? `${name} ${index + 1} of ${pictures.length}`}
        </p>
        <button
          type="button"
          onClick={() => setZoom(zoom ? null : { x: 0.5, y: 0.5 })}
          className={`${BUTTON} px-5 font-medium`}
        >
          <Icon name={zoom ? "x" : "search"} /> {zoom ? "Zoom out" : "Zoom in"}
        </button>
        <button type="button" onClick={onClose} className={`${BUTTON} w-11`} aria-label="Close">
          <Icon name="x" className="h-6 w-6" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center gap-4 sm:px-6">
        {many && step(-1, "max-sm:hidden")}
        <ZoomBox key={index} picture={picture} zoom={zoom} onZoom={setZoom} />
        {many && step(1, "max-sm:hidden")}
      </div>
      {many ? (
        <div className="flex items-center justify-center gap-2 p-4">
          {step(-1, "sm:hidden")}
          <div className="scroll-row flex gap-3 overflow-x-auto p-1 max-sm:flex-1 max-sm:justify-center-safe max-sm:gap-2">
            {pictures.map((p, i) => (
              <button
                key={p.src}
                type="button"
                onClick={() => show(i)}
                aria-label={`Show ${p.label ?? `${name.toLowerCase()} ${i + 1}`}`}
                aria-current={i === index ? "true" : undefined}
                className={`h-13 w-18 shrink-0 overflow-hidden rounded-photo transition sm:h-16 sm:w-24 ${
                  i === index ? "ring-2 ring-brass" : "opacity-60 hover:opacity-100"
                }`}
              >
                <Photo src={p.src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          {step(1, "sm:hidden")}
        </div>
      ) : (
        <div className="h-6" />
      )}
    </div>,
    document.body,
  );
}

function ZoomBox({ picture, zoom, onZoom }) {
  const box = useRef(null);
  const drag = useRef(null); // the mouse is down: { x, y, left, top, moved }

  // Enlarged: bring the chosen point into the middle
  useLayoutEffect(() => {
    const el = box.current;
    if (!zoom || !el) return;
    el.scrollLeft = zoom.x * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = zoom.y * el.scrollHeight - el.clientHeight / 2;
  }, [zoom]);

  // The mouse drags the picture. Fingers scroll the box without any help.
  function handleDown(event) {
    if (event.button !== 0) return;
    const { scrollLeft: left, scrollTop: top } = box.current;
    drag.current = { x: event.clientX, y: event.clientY, left, top, moved: false };
  }
  function handleMove(event) {
    const d = drag.current;
    if (!d || event.pointerType !== "mouse") return;
    const [dx, dy] = [event.clientX - d.x, event.clientY - d.y];
    if (Math.hypot(dx, dy) > DRAG_START) d.moved = true;
    if (!zoom || !d.moved) return;
    box.current.scrollLeft = d.left - dx;
    box.current.scrollTop = d.top - dy;
  }
  function handleClick(event) {
    const moved = drag.current?.moved;
    drag.current = null;
    if (moved) return;
    const area = box.current.getBoundingClientRect();
    onZoom(
      zoom
        ? null
        : {
            x: (event.clientX - area.left) / area.width,
            y: (event.clientY - area.top) / area.height,
          },
    );
  }

  return (
    <div
      ref={box}
      tabIndex={zoom ? 0 : -1}
      role={zoom ? "group" : undefined}
      aria-label={zoom ? "Enlarged picture. Use the arrow keys to look around." : undefined}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerLeave={() => (drag.current = null)}
      onClick={handleClick}
      className={`scroll-row h-full min-w-0 flex-1 -outline-offset-2 select-none ${
        zoom ? "cursor-grab overflow-auto active:cursor-grabbing" : "cursor-zoom-in overflow-hidden"
      }`}
    >
      <Photo
        src={picture.src}
        alt={picture.alt}
        draggable={false}
        className={`max-w-none object-contain ${zoom ? "h-[200%] w-[200%]" : "h-full w-full"}`}
      />
    </div>
  );
}
