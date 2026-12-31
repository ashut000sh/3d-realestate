// "Location" and "Nearby places" on the Listing page.
// Map with category markers (the buttons above it show/hide each category), and beside it a list
// grouped by category with distance and walking time. Data: GET /api/listings/:id/nearby (OpenStreetMap).
// Pick a place (in the list, on a marker, or anywhere on the map) to see the real walking
// route drawn on the map: GET /api/listings/:id/route.
// <NearbySection listingId={7} title="Family house" lat={27.71} lng={85.32} district="Kathmandu" />
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { NEARBY } from "@realestate/shared";
import Icon from "../../components/Icon.jsx";
import Input from "../../components/Input.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import Notice from "../../components/Notice.jsx";
import ShareButton from "../../components/ShareButton.jsx";
import { useNearScreen } from "../../hooks/useNearScreen.js";
import { getNearbyPlaces, getWalkingRoute } from "../../services/listings.service.js";
import { mapLink } from "../../utils/shareLink.js";
import RouteCard from "./RouteCard.jsx";
import { CATEGORIES, formatDistance, walkTime } from "./nearbyCategories.js";

// The map program and its tiles are only fetched when the visitor gets near the map.
// The flat one is for browsers that cannot draw the 3D map
const ListingMap3D = lazy(() => import("./ListingMap3D.jsx"));
const ListingMap = lazy(() => import("./ListingMap.jsx"));
const MAP_PLACE = <Skeleton className="h-[26rem] rounded-hero lg:h-[40rem]" />;

const SHOWN_PER_GROUP = 3; // the rest behind "Show all"
const NO_ROUTE = { status: "idle", target: null, data: null, error: "" };

export default function NearbySection({ listingId, title, lat, lng, district }) {
  // loadedId = which listing the data belongs to; different from listingId = loading
  const [loaded, setLoaded] = useState({ loadedId: null, items: [], message: null, error: "" });
  const [hidden, setHidden] = useState(() => new Set()); // categories switched off
  const [expanded, setExpanded] = useState(() => new Set()); // groups showing every place
  const [filter, setFilter] = useState(""); // the "find a place" box
  // Walking route: { status: "idle" | "loading" | "ready" | "error", target, data, error }
  const [route, setRoute] = useState(NO_ROUTE);
  const routeTicket = useRef(0); // only the newest route answer is shown
  const [mapBox, mapNear] = useNearScreen();
  const [flat, setFlat] = useState(false); // the 3D map could not be drawn
  const NearbyMap = flat ? ListingMap : ListingMap3D;
  const loading = loaded.loadedId !== listingId;

  useEffect(() => {
    let cancelled = false;
    getNearbyPlaces(listingId)
      .then(
        (data) =>
          !cancelled &&
          setLoaded({ loadedId: listingId, items: data.items, message: data.message, error: "" }),
      )
      .catch(
        (err) =>
          !cancelled &&
          setLoaded({ loadedId: listingId, items: [], message: null, error: err.message }),
      );
    return () => {
      cancelled = true;
    };
  }, [listingId]);

  // Ask for the walking route to a place (or a point picked on the map)
  function walkTo(target) {
    const ticket = ++routeTicket.current;
    setRoute({ status: "loading", target, data: null, error: "" });
    // On phones the list sits under the map: bring the map back into view
    const box = mapBox.current?.getBoundingClientRect();
    if (box && (box.top < 0 || box.bottom > window.innerHeight)) {
      mapBox.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    getWalkingRoute(listingId, { lat: target.lat, lng: target.lng })
      .then((data) => {
        if (ticket === routeTicket.current) setRoute({ status: "ready", target, data, error: "" });
      })
      .catch((err) => {
        if (ticket !== routeTicket.current) return;
        const error =
          err.status === 429
            ? "Too many route requests. Please wait a minute and try again."
            : err.message;
        setRoute({ status: "error", target, data: null, error });
      });
  }

  function clearRoute() {
    routeTicket.current += 1; // an answer still on its way is ignored
    setRoute(NO_ROUTE);
  }

  const { items, message, error } = loaded;
  const groups = CATEGORIES.map((c) => ({
    ...c,
    places: items.filter((p) => p.category === c.key),
  })).filter((g) => g.places.length > 0);
  const visiblePlaces = items.filter((p) => !hidden.has(p.category));
  const query = filter.trim().toLowerCase();
  const shownGroups = groups
    .map((g) => ({ ...g, places: g.places.filter((p) => p.name.toLowerCase().includes(query)) }))
    .filter((g) => g.places.length > 0);

  const toggle = (setter, key) =>
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <section aria-labelledby="map-title">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div>
          <h2 id="map-title" className="page-title-sm">
            Location
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            {district}, with places within {NEARBY.RADIUS_METERS / 1000} km. Choose a place in the
            list, or any point on the map, to see the walking route.
          </p>
        </div>
        <ShareButton
          url={mapLink({ lat, lng })}
          text={`Location of ${title}`}
          title={title}
          label="Share location"
          variant="plain"
        />
      </div>

      {/* Show or hide each kind of place on the map */}
      {loading && (
        <div className="mt-8 flex flex-wrap gap-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-28 rounded-full max-lg:h-11" />
          ))}
        </div>
      )}
      {!loading && groups.length > 0 && (
        <div role="group" aria-label="Show on the map" className="mt-8 flex flex-wrap gap-2">
          {groups.map((g) => {
            const on = !hidden.has(g.key);
            return (
              <button
                key={g.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(setHidden, g.key)}
                className={`inline-flex h-10 items-center gap-2 rounded-full pr-4 pl-3 text-sm font-semibold transition-colors max-lg:h-11 ${
                  on
                    ? "bg-ink text-on-ink hover:bg-ink-soft hover:text-white"
                    : "bg-surface text-muted ring-1 ring-border hover:bg-subtle"
                }`}
              >
                <Icon name={on ? g.icon : "eyeOff"} className="h-4 w-4" />
                {g.label}
                <span className="font-normal tabular-nums">{g.places.length}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Computers: the list has a frame as high as the map and scrolls in it */}
      <div className="mt-4 grid gap-4 lg:h-[40rem] lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div ref={mapBox} className="min-w-0">
          {mapNear ? (
            <Suspense fallback={MAP_PLACE}>
              <NearbyMap
                onFail={() => setFlat(true)}
                lat={lat}
                lng={lng}
                places={loading ? [] : visiblePlaces}
                route={route.status === "ready" ? route.data : null}
                destination={route.status === "idle" ? null : route.target}
                onPlaceClick={walkTo}
                onMapClick={(point) =>
                  walkTo({ id: "map-point", name: "the point you chose", ...point })
                }
                overlay={
                  route.status !== "idle" && <RouteCard state={route} onClear={clearRoute} />
                }
              />
            </Suspense>
          ) : (
            MAP_PLACE
          )}
        </div>

        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-hero bg-surface shadow-soft ring-1 ring-ink/5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:p-5">
            <h3 className="text-xl font-semibold tracking-tight">Nearby places</h3>
            {!loading && groups.length > 0 && (
              <Input
                type="search"
                name="nearby"
                icon="search"
                aria-label="Find a place nearby"
                placeholder="Find a place nearby"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full sm:w-64 lg:w-full"
              />
            )}
          </div>

          <div className="scroll-card p-4 sm:p-5 lg:min-h-0 lg:overflow-y-auto">
            {loading ? (
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-1" aria-busy="true">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="space-y-4">
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <Notice tone="danger" title="The nearby places could not be loaded">
                {error}
              </Notice>
            ) : groups.length === 0 ? (
              <Notice title={message ? undefined : "No nearby places are known for this area"}>
                {message ??
                  "OpenStreetMap has no schools, shops or bus stops close to here. You can still choose a point on the map to see a walking route."}
              </Notice>
            ) : shownGroups.length === 0 ? (
              <p className="text-muted" role="status">
                No nearby place matches “{filter.trim()}”. Try another name.
              </p>
            ) : (
              <div className="grid items-start gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-1">
                {shownGroups.map((g) => {
                  const open = expanded.has(g.key) || Boolean(query);
                  const shown = open ? g.places : g.places.slice(0, SHOWN_PER_GROUP);
                  return (
                    <PlaceGroup
                      key={g.key}
                      group={g}
                      shown={shown}
                      open={open}
                      onToggle={query ? null : () => toggle(setExpanded, g.key)}
                      activeId={route.status === "idle" ? null : route.target?.id}
                      onPick={walkTo}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// One kind of place with its nearest few. onToggle: "Show all" / "Show fewer" (null = no button)
function PlaceGroup({ group, shown, open, onToggle, activeId, onPick }) {
  return (
    <div className="min-w-0">
      <h4 className="flex items-center gap-3 font-semibold">
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary-soft text-primary">
          <Icon name={group.icon} className="h-5 w-5" />
        </span>
        {group.label}
      </h4>
      <ul className="mt-2">
        {shown.map((place) => {
          const active = activeId !== null && activeId === place.id;
          return (
            <li key={place.id ?? `${place.lat}-${place.lng}`}>
              <button
                type="button"
                onClick={() => onPick(place)}
                aria-pressed={active}
                aria-label={`Show the walking route to ${place.name}, ${formatDistance(place.distanceMeters)} away`}
                className={`flex min-h-11 w-full items-center justify-between gap-4 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                  active ? "bg-primary-soft font-semibold text-primary" : "hover:bg-subtle"
                }`}
              >
                <span className="min-w-0 truncate" title={place.name}>
                  {place.name}
                </span>
                <span className="shrink-0 text-right font-normal text-muted tabular-nums">
                  {formatDistance(place.distanceMeters)}, {walkTime(place.distanceMeters)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {group.places.length > SHOWN_PER_GROUP && onToggle && (
        <button type="button" onClick={onToggle} className="link -mb-2 h-11 px-3 text-sm">
          {open ? "Show fewer" : `Show all ${group.places.length}`}
        </button>
      )}
    </div>
  );
}
