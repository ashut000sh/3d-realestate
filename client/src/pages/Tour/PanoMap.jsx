// Small map of the 360° walkthrough: the spots of the floor you are on, seen from above (the
// street at the bottom). The gold dot is where you are; click another dot to go there.
// map: from panoramaTour.js ({ floors, plans, spots: [{ name, room, x, z, floor }], links }). A floor
// with a plan shows it behind the dots. label: the name of the only floor there is ("Level 3").
const PAD_M = 1;

function floorName(floor, floors) {
  if (floors === 1) return "Floor plan";
  if (floors === 2) return floor === 0 ? "Ground floor" : "Upper floor";
  return floor === 0 ? "Ground floor" : `Floor ${floor + 1}`;
}

export default function PanoMap({ map, floor, current, label, onGo }) {
  const name = label ?? floorName(floor, map.floors);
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
      className="tour-ui tour-panel absolute top-22 right-edge-4 z-20 w-52 animate-fade-in p-4 max-sm:hidden"
    >
      <p className="pb-2 text-sm font-medium">{name}</p>
      <svg
        viewBox={`${left} ${top} ${width} ${height}`}
        className="max-h-48 w-full"
        role="group"
        aria-label={`${name}: spots`}
      >
        {plan && (
          <image
            href={plan.url}
            x={plan.x0}
            y={plan.z0}
            width={plan.x1 - plan.x0}
            height={plan.z1 - plan.z0}
            opacity={0.3}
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
              className="stroke-control"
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
                on
                  ? ""
                  : "cursor-pointer outline-none [&:focus-visible>circle]:stroke-accent [&:focus-visible>circle]:[stroke-width:0.18]"
              }
            >
              <title>{spot.room}</title>
              <circle cx={spot.x} cy={spot.z} r={0.7} fill="transparent" />
              <circle
                cx={spot.x}
                cy={spot.z}
                r={on ? 0.38 : 0.26}
                className={on ? "fill-accent stroke-white" : "fill-white"}
                strokeWidth={on ? 0.1 : 0}
              />
            </g>
          );
        })}
      </svg>
    </nav>
  );
}
