// Small floor plan of a photo walkthrough (tour.json "map" + each stop's "at" on it): a dot for
// every place the photos were taken, the gold one where you are, with a cone the way the photo looks
// ("look", degrees: 0 = up the plan). Click a dot to walk there.
// Open by default on larger screens; on phones it folds down to its title so the photo stays clear.
// It stays above the middle of the screen, where the side Turn buttons are.
import { useState } from "react";
import Icon from "../../components/Icon.jsx";

const startOpen = () =>
  typeof window === "undefined" || window.matchMedia("(min-width: 640px)").matches;

export default function PhotoMap({ tour, base, current, onGo }) {
  const [open, setOpen] = useState(startOpen);
  const map = tour.map;

  // One dot per place: stops taken from the same spot share it (the first one is where a click goes)
  const spots = [];
  const byKey = new Map();
  for (const view of tour.views) {
    if (!view.at) continue;
    const key = view.at.join(",");
    let spot = byKey.get(key);
    if (!spot) {
      spot = { key, x: view.at[0], y: view.at[1], first: view, ids: new Set(), rooms: new Set() };
      byKey.set(key, spot);
      spots.push(spot);
    }
    spot.ids.add(view.id);
    spot.rooms.add(view.room);
  }
  const hereView = tour.views.find((view) => view.id === current);
  const hereKey = hereView?.at?.join(",");
  // The view cone: a wedge 70° wide, 7 plan units long
  let cone = null;
  if (hereView?.at && hereView.look !== undefined) {
    const [x, y] = hereView.at;
    const point = (deg) => {
      const a = ((hereView.look + deg) * Math.PI) / 180;
      return `${(x + Math.sin(a) * 7).toFixed(2)} ${(y - Math.cos(a) * 7).toFixed(2)}`;
    };
    cone = `M ${x} ${y} L ${point(-35)} A 7 7 0 0 1 ${point(35)} Z`;
  }
  const label = map.label ?? "Floor plan";

  return (
    <nav
      aria-label="Floor plan of the walkthrough"
      className="glass absolute top-36 right-3 z-20 w-36 animate-fade-up rounded-2xl p-2 sm:top-24 sm:right-5 sm:w-44"
    >
      <button
        type="button"
        onClick={() => setOpen((now) => !now)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-1 text-[11px] font-semibold tracking-wide text-white/70 uppercase hover:text-white"
      >
        {label}
        <Icon name="chevronRight" className={`h-3.5 w-3.5 transition ${open ? "rotate-90" : ""}`} />
      </button>
      {open && (
        <svg
          viewBox={`0 0 ${map.width} ${map.height}`}
          className="mt-1 max-h-[calc(50vh-9.5rem)] w-full"
          role="group"
          aria-label={`${label}: places in the walkthrough`}
        >
          <image href={base + map.image} x={0} y={0} width={map.width} height={map.height} />
          {cone && <path d={cone} fill="var(--color-accent)" opacity={0.35} pointerEvents="none" />}
          {spots.map((spot) => {
            const on = spot.key === hereKey;
            const name = [...spot.rooms].join(" / ");
            return (
              <g
                key={spot.key}
                role="button"
                tabIndex={on ? -1 : 0}
                aria-label={on ? `${name} (you are here)` : `Go to ${name}`}
                aria-current={on ? "location" : undefined}
                onClick={() => !on && onGo(spot.first.id)}
                onKeyDown={(event) => {
                  if (!on && (event.key === "Enter" || event.key === " ")) {
                    event.preventDefault();
                    onGo(spot.first.id);
                  }
                }}
                className={
                  on ? "" : "cursor-pointer outline-none [&:focus-visible>circle]:stroke-white"
                }
              >
                <title>{name}</title>
                <circle cx={spot.x} cy={spot.y} r={2.6} fill="transparent" />
                {on && (
                  <circle cx={spot.x} cy={spot.y} r={2.4} fill="var(--color-accent)" opacity={0.3}>
                    <animate
                      attributeName="r"
                      values="1.6;3;1.6"
                      dur="1.8s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
                <circle
                  cx={spot.x}
                  cy={spot.y}
                  r={on ? 1.35 : 0.95}
                  fill={on ? "var(--color-accent)" : "rgb(255 255 255 / 0.85)"}
                  stroke={on ? "white" : "transparent"}
                  strokeWidth={0.35}
                />
              </g>
            );
          })}
        </svg>
      )}
    </nav>
  );
}
