// The seller's compass: a ring over the house, seen from above, that is turned until N points to
// true north. The sunlight on the model follows while it turns.
// <HouseDirection degrees={40} facing="south_east" busy error onTurn={setDegrees} onSize={...} onSave={...} onCancel={...} />
//   onSize: called with the width of the ring in pixels, so that the house can be made to fit
//   degrees: clockwise from the top of the picture (the model's -Z axis) to north, 0-359
import { useEffect, useEffectEvent, useRef } from "react";
import { FACING_LABEL } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Notice from "../../components/Notice.jsx";

const STEPS = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 15,
  PageDown: -15,
};
const LETTERS = [
  ["N", 0],
  ["E", 90],
  ["S", 180],
  ["W", 270],
];
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
const whole = (degrees) => ((Math.round(degrees) % 360) + 360) % 360;

export default function HouseDirection({
  degrees,
  facing,
  busy,
  error,
  onTurn,
  onSize,
  onSave,
  onCancel,
}) {
  const ringRef = useRef(null);
  const drag = useRef(null); // { from: angle of the pointer, start: degrees then }

  // The keyboard works at once
  useEffect(() => ringRef.current.focus(), []);

  const tellSize = useEffectEvent((entries) => onSize(entries[0].contentRect.width));
  useEffect(() => {
    const observer = new ResizeObserver((entries) => tellSize(entries));
    observer.observe(ringRef.current);
    return () => observer.disconnect();
  }, []);

  function pointerAngle(event) {
    const box = ringRef.current.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height / 2);
    return (Math.atan2(x, -y) * 180) / Math.PI;
  }

  function handleDown(event) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { from: pointerAngle(event), start: degrees };
  }

  function handleMove(event) {
    if (!drag.current) return;
    onTurn(whole(drag.current.start + pointerAngle(event) - drag.current.from));
  }

  function handleKey(event) {
    if (event.key === "Escape") return onCancel();
    const step = event.key === "Home" ? -degrees : STEPS[event.key];
    if (step === undefined) return;
    event.preventDefault();
    onTurn(whole(degrees + step));
  }

  return (
    <>
      {/* In the middle, like the house (TourViewer.fitDirection) */}
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        <svg
          ref={ringRef}
          viewBox="-100 -100 200 200"
          role="slider"
          tabIndex={0}
          aria-label="Direction of north"
          aria-valuemin={0}
          aria-valuemax={359}
          aria-valuenow={degrees}
          aria-valuetext={`North is ${degrees} degrees clockwise from the top of the picture`}
          className="tour-compass pointer-events-auto cursor-grab touch-none rounded-full active:cursor-grabbing"
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={handleKey}
        >
          <circle r="90" className="tour-compass-band" />
          <g transform={`rotate(${degrees})`}>
            {TICKS.filter((tick) => tick % 90 !== 0).map((tick) => (
              <line
                key={tick}
                y1={-97}
                y2={tick % 45 === 0 ? -89 : tick % 15 === 0 ? -92 : -94.5}
                transform={`rotate(${tick})`}
                className="tour-compass-tick"
              />
            ))}
            <path d="M0 -79 5 -70H-5Z" className="tour-compass-north" />
            {LETTERS.map(([letter, at]) => (
              <g key={letter} transform={`rotate(${at}) translate(0 -90)`}>
                {letter === "N" && <circle r="7.5" className="tour-compass-north" />}
                {/* Always upright, however the ring is turned */}
                <text
                  transform={`rotate(${-at - degrees})`}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={letter === "N" ? "tour-compass-n" : "tour-compass-letter"}
                >
                  {letter}
                </text>
              </g>
            ))}
          </g>
        </svg>
      </div>

      <section
        aria-label="Direction of the house"
        className="tour-panel tour-compass-panel absolute inset-x-0 bottom-0 z-30 animate-fade-in p-4 max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:pb-safe-b sm:bottom-4 sm:mx-auto sm:max-w-lg xl:top-22 xl:right-auto xl:bottom-auto xl:left-edge-4 xl:mx-0 xl:w-80 xl:p-6"
      >
        <h2 className="text-lg font-semibold tracking-tight">Direction of the house</h2>
        <p className="mt-1 text-sm text-muted">
          You see the house from above. Turn the ring until N points to north. The compass on your
          phone or a map shows you where that is.
        </p>
        {facing && (
          <p className="mt-2 text-sm text-muted">
            In your property facts this home faces {FACING_LABEL[facing].toLowerCase()}.
          </p>
        )}
        {error && (
          <Notice tone="danger" className="mt-4">
            {error}
          </Notice>
        )}
        <div className="mt-4 flex items-center gap-2 max-sm:mb-4">
          <Button size="sm" variant="sun" loading={busy} onClick={onSave}>
            Save the direction
          </Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          <output className="ml-auto text-sm font-medium tabular-nums">{degrees}°</output>
        </div>
      </section>
    </>
  );
}
