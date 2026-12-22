// Small map of the 360° walkthrough: the spots of the floor you are on, seen from above (the
// street at the bottom). The gold dot is where you are; click another dot to go there.
// map: from panoramaTour.js ({ floors, plans, spots: [{ name, room, x, z, floor }], links }). A floor
// with a plan shows it behind the dots (faintly, unless the plan says how strongly: opacity).
const PAD_M = 1;

function floorName(floor, floors) {
  if (floors === 2) return floor === 0 ? "Ground floor" : "Upper floor";
  return floor === 0 ? "Ground floor" : `Floor ${floor + 1}`;
}

export default function PanoMap({ map, floor, current, onGo }) {
  // One scale for every floor, so the dots stay put when you go up or down
  const xs = map.spots.map((spot) => spot.x);
  const zs = map.spots.map((spot) => spot.z);
  const left = Math.min(...xs) - PAD_M;
  const top = Math.min(...zs) - PAD_M;
  const width = Math.max(...xs) - left + PAD_M;
  const height = Math.max(...zs) - top + PAD_M;
  const here = map.spots.filter((spot) => spot.floor === floor);
  const byName = new Map(here.map((spot) => [spot.name, spot]));
  const plan = map.plans?.[floor];

  return (
    <nav
      aria-label="Map of the 360° spots"
      className="glass absolute top-44 right-3 z-20 hidden w-44 animate-fade-up rounded-2xl p-2 sm:right-5 sm:block"
    >
      <p className="px-1 pb-1 text-[11px] font-semibold tracking-wide text-white/70 uppercase">
        {floorName(floor, map.floors)}
      </p>
      <svg
        viewBox={`${left} ${top} ${width} ${height}`}
        className="max-h-48 w-full"
        role="group"
        aria-label={`${floorName(floor, map.floors)}: spots`}
      >
        {plan && (
          <image
            href={plan.url}
            x={plan.x0}
            y={plan.z0}
            width={plan.x1 - plan.x0}
            height={plan.z1 - plan.z0}
            opacity={plan.opacity ?? 0.3}
            preserveAspectRatio="none"
          />
        )}
        {map.links.map(([a, b]) => {
          const from = byName.get(a);
          const to = byName.get(b);
          if (!from || !to) return null;
          return (
            <line
              key={`${a}-${b}`}
              x1={from.x}
              y1={from.z}
              x2={to.x}
              y2={to.z}
              stroke="rgb(255 255 255 / 0.28)"
              strokeWidth={0.09}
            />
          );
        })}
        {here.map((spot) => {
          const on = spot.name === current;
          return (
            <g
              key={spot.name}
              role="button"
              tabIndex={on ? -1 : 0}
              aria-label={on ? `${spot.room} (you are here)` : `Go to ${spot.room}`}
              aria-current={on ? "location" : undefined}
              onClick={() => !on && onGo(spot.name)}
              onKeyDown={(event) => {
                if (!on && (event.key === "Enter" || event.key === " ")) {
                  event.preventDefault();
                  onGo(spot.name);
                }
              }}
              className={
                on ? "" : "cursor-pointer outline-none [&:focus-visible>circle]:stroke-white"
              }
            >
              <title>{spot.room}</title>
              <circle cx={spot.x} cy={spot.z} r={0.7} fill="transparent" />
              <circle
                cx={spot.x}
                cy={spot.z}
                r={on ? 0.38 : 0.26}
                fill={on ? "var(--color-accent)" : "rgb(255 255 255 / 0.8)"}
                stroke={on ? "white" : "transparent"}
                strokeWidth={0.1}
              />
            </g>
          );
        })}
      </svg>
    </nav>
  );
}
