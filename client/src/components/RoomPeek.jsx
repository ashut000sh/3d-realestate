// A look around inside, on the photo of a listing card. With the mouse on the card, the 360° picture
// of a room fades in over the photo and turns with the mouse. The "360°" button does the same for
// fingers and the keyboard: then the room is turned by dragging.
// <RoomPeek room="Living hall" pictures={["/tours/peek/aawas-farm-house.webp"]} yaw={0.4} />
//   goes into the frame of the photo, inside the card's <article>. pictures: one, or one for each time
//   of day (utils/daytime.js); yaw: where to look first, in radians. All from utils/sampleTours.js
import { useEffect, useRef, useState } from "react";
import { DAYTIMES, nowInNepal } from "../utils/daytime.js";
import { RoomPano } from "../utils/roomPano.js";
import Icon from "./Icon.jsx";

const WAIT_MS = 160; // a mouse that only crosses the card starts nothing
const FADE_MS = 400;
const TURN = 1.9; // radians from the middle of the card to its side
const TILT = 0.2;

const wants = (query) => window.matchMedia(query).matches;
const savesData = () => Boolean(navigator.connection?.saveData);

// paused: the visitor looks at other photos of the card
export default function RoomPeek({ room, pictures, yaw = 0, paused = false }) {
  const [asked, setBy] = useState(null); // who looks: "mouse", "button" or nobody
  const [drawn, setShown] = useState(false);
  const by = paused ? null : asked;
  const shown = drawn && !paused;
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const viewRef = useRef(null);
  const aimRef = useRef({ x: 0, y: 0 }); // where the mouse is on the card, -1 to 1
  const dragRef = useRef(null);
  const byRef = useRef(by);
  const pausedRef = useRef(paused);
  useEffect(() => {
    byRef.current = by;
    pausedRef.current = paused;
  }, [by, paused]);

  useEffect(() => {
    const card = boxRef.current.closest("article");
    let timer;
    const enter = ({ pointerType }) => {
      if (pointerType !== "mouse" || savesData() || wants("(prefers-reduced-motion: reduce)"))
        return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        setBy((now) => now ?? "mouse");
        setShown(Boolean(viewRef.current)); // still there from a moment ago
      }, WAIT_MS);
    };
    const move = ({ pointerType, clientX, clientY }) => {
      if (pointerType !== "mouse") return;
      const box = card.getBoundingClientRect();
      const part = (at, start, size) => Math.min(1, Math.max(-1, ((at - start) / size) * 2 - 1));
      aimRef.current = {
        x: part(clientX, box.left, box.width),
        y: part(clientY, box.top, box.height),
      };
      if (byRef.current === "mouse") {
        viewRef.current?.lookTo(yaw + aimRef.current.x * TURN, aimRef.current.y * TILT);
      }
    };
    const leave = ({ pointerType }) => {
      clearTimeout(timer);
      if (pausedRef.current) setBy(null);
      if (pointerType !== "mouse" || byRef.current !== "mouse") return;
      setShown(false);
      timer = setTimeout(() => setBy((now) => (now === "mouse" ? null : now)), FADE_MS);
    };
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", leave);
    return () => {
      clearTimeout(timer);
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", leave);
    };
  }, [yaw]);

  // The view exists only while somebody looks
  useEffect(() => {
    if (!by) return undefined;
    let view;
    try {
      const drift = by === "button" && !wants("(prefers-reduced-motion: reduce)");
      view = new RoomPano(canvasRef.current, {
        url: (i) => pictures[i],
        count: pictures.length,
        yaw,
        drift,
      });
    } catch {
      return undefined; // no WebGL 2: the photo stays
    }
    const now = DAYTIMES.findIndex(({ name }) => name === nowInNepal().name);
    const time = pictures.length > 1 ? now : 0;
    view.setTime(time);
    view.load(time).then(
      () => {
        if (view.gone) return;
        viewRef.current = view;
        view.resize();
        view.show(true);
        if (by === "mouse") view.lookTo(yaw + aimRef.current.x * TURN, aimRef.current.y * TILT);
        setShown(true);
      },
      () => {}, // the picture is not on this computer: the photo stays
    );
    return () => {
      viewRef.current = null;
      view.destroy();
    };
  }, [by, pictures, yaw]);

  function toggle() {
    setShown(false);
    setBy(by === "button" ? null : "button");
  }

  const drag = {
    onPointerDown(event) {
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = { x: event.clientX, y: event.clientY };
      viewRef.current?.hold(true);
    },
    onPointerMove(event) {
      if (!dragRef.current) return;
      const { x, y } = dragRef.current;
      viewRef.current?.turn(event.clientX - x, event.clientY - y);
      dragRef.current = { x: event.clientX, y: event.clientY };
    },
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
  };
  function endDrag() {
    dragRef.current = null;
    viewRef.current?.hold(false);
  }

  return (
    <div
      ref={boxRef}
      data-peek={by ?? undefined}
      className="pointer-events-none absolute inset-0 z-2"
    >
      {by && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`h-full w-full transition-opacity duration-[400ms] ${shown ? "" : "opacity-0"}`}
        />
      )}
      {by === "button" && shown && (
        <div
          aria-hidden="true"
          className="pointer-events-auto absolute inset-0 z-1 cursor-grab touch-none"
          {...drag}
        />
      )}
      <span
        aria-hidden="true"
        className={`glass pointer-events-none absolute left-4 flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-white transition-opacity duration-300 ${
          by === "button" ? "bottom-5" : "bottom-21"
        } ${shown ? "" : "opacity-0"}`}
      >
        <Icon name="pano" className="h-4 w-4" />
        {by === "button" ? "Drag to look around" : room}
      </span>
      <button
        type="button"
        aria-pressed={by === "button"}
        aria-label={`Look around in 360°: ${room}`}
        onClick={toggle}
        className="pointer-events-auto absolute top-17 right-3 z-1 flex h-11 w-11 items-center justify-center rounded-full bg-surface text-xs font-bold text-text transition hover:bg-ink hover:text-on-ink aria-pressed:bg-ink aria-pressed:text-on-ink pointer-fine:not-aria-pressed:not-focus-visible:opacity-0 pointer-fine:group-hover/home:opacity-100!"
      >
        {by === "button" ? <Icon name="x" className="h-5 w-5" /> : "360°"}
      </button>
    </div>
  );
}
