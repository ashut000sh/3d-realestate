// The search results on a map, with the same homes in a list beside it. The map stands in 3D
// (ResultsMap3D.jsx); browsers that cannot draw that get a flat one (ResultsMapFlat.jsx).
// Owner: M3. One price tag per listing that has lat/lng. The map moves to fit them.
// Pointing at a home in the list colours its price tag, and the other way round.
import { Suspense, lazy, useRef, useState } from "react";
import { LISTING_TYPE } from "@realestate/shared";
import { TYPE_COLOR } from "../../components/ListingCard.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import { LISTING_TYPE_LABEL } from "../../utils/formatPrice.js";
import ResultRow from "./ResultRow.jsx";

const ResultsMap3D = lazy(() => import("./ResultsMap3D.jsx"));
const ResultsMapFlat = lazy(() => import("./ResultsMapFlat.jsx"));

// On computers the map and the list fill the window together
const MAP_HEIGHT = "lg:h-[max(32rem,calc(100dvh-var(--spacing-header)-1rem))]";

// The three districts of the Kathmandu valley are one place on a map of Nepal
const VALLEY = ["Kathmandu", "Lalitpur", "Bhaktapur"];
const regionOf = ({ district }) => (VALLEY.includes(district) ? "Kathmandu valley" : district);

// [{ name, homes }], the one with most homes first
function regionsOf(listings) {
  const regions = new Map();
  for (const listing of listings) {
    const name = regionOf(listing);
    regions.set(name, [...(regions.get(name) ?? []), listing]);
  }
  return [...regions]
    .map(([name, homes]) => ({ name, homes }))
    .sort((a, b) => b.homes.length - a.homes.length);
}
const ALL_REGIONS = "All of Nepal";

// Buttons on the map for the places with homes. On phones one row to swipe.
function RegionButtons({ regions, total, chosen, onChoose, flat }) {
  if (regions.length < 2) return null;
  return (
    <div
      role="group"
      aria-label="Places on the map"
      className={`scroll-row absolute top-3 right-3 z-[500] ${flat ? "left-16" : "left-3"} flex gap-1.5 overflow-x-auto`}
    >
      {[...regions, { name: ALL_REGIONS, homes: { length: total } }].map(({ name, homes }) => (
        <button
          key={name}
          type="button"
          aria-pressed={chosen === name}
          onClick={() => onChoose(name)}
          className="flex h-11 shrink-0 items-center gap-2 rounded-md bg-surface px-4 font-semibold whitespace-nowrap shadow-lift transition-colors hover:bg-subtle aria-pressed:bg-ink aria-pressed:text-on-ink"
        >
          {name}
          <span className="text-sm font-medium tabular-nums opacity-75">{homes.length}</span>
        </button>
      ))}
    </div>
  );
}

export default function ResultsMap({ listings, loading }) {
  const [active, setActive] = useState(null); // the home pointed at, in the list or on the map
  const listRef = useRef(null);
  const [flat, setFlat] = useState(false); // the 3D map could not be drawn
  const TheMap = flat ? ResultsMapFlat : ResultsMap3D;
  const place = `${MAP_HEIGHT} h-[62svh] min-h-96 w-full rounded-hero shadow-soft`;
  const located = listings.filter(
    (listing) => typeof listing.lat === "number" && typeof listing.lng === "number",
  );
  // Most homes in one place: the map starts there, so that their prices show at once
  const regions = regionsOf(located);
  const first = regions[0]?.homes.length > located.length / 2 ? regions[0].name : ALL_REGIONS;
  const key = located.map((listing) => listing.id).join(",");
  const [choice, setChoice] = useState({ key: null, name: null }); // kept until the results change
  const region = choice.key === key ? choice.name : first;
  const inView = regions.find(({ name }) => name === region)?.homes ?? located;
  const missing = listings.length - located.length;

  // A price tag was pressed: bring its home into the list's view. Only the list moves, not the page.
  function showInList(id) {
    const list = listRef.current;
    const row = list?.querySelector(`[data-home="${id}"]`);
    if (row) list.scrollTo({ top: row.offsetTop - list.offsetTop, behavior: "smooth" });
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-x-4">
      <div className="relative">
        <Suspense fallback={<Skeleton className={place} />}>
          <TheMap
            listings={located}
            points={inView}
            active={active}
            onActive={setActive}
            onChoose={showInList}
            onFail={() => setFlat(true)}
            className={place}
          />
        </Suspense>
        <RegionButtons
          regions={regions}
          total={located.length}
          chosen={region}
          flat={flat}
          onChoose={(name) => setChoice({ key, name })}
        />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-card bg-surface px-4 py-3 text-sm font-medium max-lg:mt-2 lg:absolute lg:bottom-4 lg:left-4 lg:shadow-lift">
          {Object.values(LISTING_TYPE).map((type) => (
            <span key={type} className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${TYPE_COLOR[type]}`} />
              {LISTING_TYPE_LABEL[type]}
            </span>
          ))}
          <span className="flex items-center gap-2">
            <span className="h-4 w-7 rounded-full bg-void ring-1 ring-ink/25" /> With a 3D tour
          </span>
          {missing > 0 && (
            <span className="text-muted">
              {missing === 1 ? "1 home has" : `${missing} homes have`} no place on the map.
            </span>
          )}
        </div>
      </div>
      <ul
        ref={listRef}
        aria-label="Homes on the map"
        aria-busy={loading}
        className={`${MAP_HEIGHT} grid content-start gap-2 max-lg:mt-4 lg:overflow-y-auto lg:p-1`}
      >
        {listings.map((listing) => (
          <li key={listing.id} data-home={listing.id}>
            <ResultRow listing={listing} active={active === listing.id} onActive={setActive} />
          </li>
        ))}
      </ul>
    </div>
  );
}
