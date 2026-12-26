// The way of the sun over one day: up over the horizon, highest at midday, down in the evening, the
// moon below the line. The visitor drags it. Underneath lies an ordinary slider, so the keyboard and
// screen readers can use it as well.
// <SunPath value={1.4} onChange={setTime} />           any moment between two times
// <SunPath value={2} onChange={setTime} step={1} />    only the four times
// shown: 0 to 1, how much of the sun and its way can be seen (it fades from night to the next morning)
import { useId } from "react";
import { DAYTIMES } from "../utils/daytime.js";

const LAST = DAYTIMES.length - 1;
const W = 300; // of the drawing
const H = 76;
const MIDDLE = H / 2;
const RISE = 27; // how high the sun climbs over the horizon
const EDGE = 20; // room for the sun at both ends

const spot = (time) => ({
  x: EDGE + (time / LAST) * (W - 2 * EDGE),
  y: MIDDLE - Math.sin((time * Math.PI) / 2) * RISE,
});
const WAY = Array.from({ length: 61 }, (_, i) => spot((i / 60) * LAST))
  .map(({ x, y }, i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
  .join("");

export default function SunPath({
  value,
  onChange,
  onNear,
  step = 0.01,
  shown = 1,
  className = "",
}) {
  const { x, y } = spot(value);
  const passed = useId();
  const nearest = Math.round(value);
  const night = Math.max(0, value - 2); // 0 to 1: the sun becomes the moon
  return (
    <div
      className={`relative select-none ${className}`}
      onPointerEnter={onNear}
      onFocus={onNear}
      style={{ "--x": `${(x / W) * 100}%`, "--y": `${(y / H) * 100}%` }}
    >
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="block w-full overflow-visible">
          <defs>
            <clipPath id={passed}>
              <rect x="0" y="0" width={x} height={H} />
            </clipPath>
          </defs>
          <path
            d={`M0 ${MIDDLE}H${W}`}
            className="stroke-white/30"
            strokeWidth="1"
            strokeDasharray="2 5"
            strokeLinecap="round"
          />
          <path
            d={WAY}
            fill="none"
            className="stroke-white/35"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d={WAY}
            fill="none"
            clipPath={`url(#${passed})`}
            opacity={shown}
            className="stroke-sun"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
        <span
          aria-hidden="true"
          className={`sun-disc ${step === 1 ? "transition-[left,top,background-color] duration-700 ease-soft" : ""}`}
          style={{
            opacity: shown,
            backgroundColor: `color-mix(in oklab, var(--color-sun), white ${night * 100}%)`,
          }}
        />
        <input
          type="range"
          min="0"
          max={LAST}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-label="Time of day"
          aria-valuetext={DAYTIMES[nearest].label}
          className="sun-input peer"
        />
      </div>
      <ul aria-hidden="true" className="mt-1 flex justify-between text-sm">
        {DAYTIMES.map((time, i) => (
          <li
            key={time.name}
            className={`pointer-events-none w-16 text-center transition-colors first:-ml-3 last:-mr-3 ${
              i === nearest ? "font-semibold text-white" : "text-white/75"
            }`}
          >
            {time.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
