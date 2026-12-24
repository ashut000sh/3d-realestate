// The search results on a map (Leaflet + OpenStreetMap), with the same homes in a list beside it.
// Owner: M3. One price tag per listing that has lat/lng. The map zooms to fit them.
// Homes whose tags would cover each other share one ("6 homes"): pressing it moves the map closer.
// Pointing at a home in the list darkens its price tag, and the other way round.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { formatCompactPrice, formatPrice } from "../../utils/formatPrice.js";
import ResultRow from "./ResultRow.jsx";

// Price tags instead of Leaflet's blue pins. Green = the home has a 3D tour.
// data-active is set on the tag's wrapper, see PriceTag.
const TAG =
  "origin-bottom rounded-md border px-2 py-1 text-xs font-semibold whitespace-nowrap shadow-soft transition-[background-color,scale] group-data-active/tag:scale-120 group-data-active/tag:border-ink group-data-active/tag:bg-ink group-data-active/tag:text-white";
const WITH_TOUR = "border-primary bg-primary text-white";
const NO_TOUR = "border-control bg-surface text-text";
const TOGETHER = "border-ink bg-ink text-white";

const tagIcon = (text, colours) =>
  L.divIcon({
    className: "group/tag",
    iconSize: null,
    html: `<div class="inline-block -translate-x-1/2 -translate-y-full tabular-nums ${TAG} ${colours}">${text}</div>`,
  });
const priceIcon = (listing) =>
  tagIcon(formatCompactPrice(listing.price), listing.hasTour ? WITH_TOUR : NO_TOUR);

// The room one tag needs on the map, in pixels
const TAG_SIZE = { x: 84, y: 34 };
const CLOSEST_ZOOM = 17;

// Puts homes together whose tags would lie on top of each other at this zoom:
// [{ homes: [listing, ...], at: { x, y } }, ...]
function groupByPlace(listings, map, zoom) {
  const groups = listings.map((listing) => ({
    homes: [listing],
    at: map.project([listing.lat, listing.lng], zoom),
  }));
  const covers = (a, b) =>
    Math.abs(a.at.x - b.at.x) < TAG_SIZE.x && Math.abs(a.at.y - b.at.y) < TAG_SIZE.y;
  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
      const [a, b] = [groups[i], groups[j]];
      if (!covers(a, b)) continue;
      const all = a.homes.length + b.homes.length;
      const middle = (axis) => (a.at[axis] * a.homes.length + b.at[axis] * b.homes.length) / all;
      groups[i] = { homes: [...a.homes, ...b.homes], at: L.point(middle("x"), middle("y")) };
      groups.splice(j, 1);
      i = -1; // the shared tag stands elsewhere: look at all of them again
      break;
    }
  }
  return groups;
}

// On computers the map and the list fill the window together
const MAP_HEIGHT = "lg:h-[max(30rem,calc(100dvh-var(--spacing-header)-7rem))]";

// Centre of Nepal, used when there are no results to show
const NEPAL_CENTRE = [28.1, 84.1];
const NEPAL_ZOOM = 7;

// Without the zoom animation: Leaflet throws an error when the map closes in the middle of one
const AT_ONCE = { animate: false };

// Moves the map so every marker is visible
function FitToMarkers({ points }) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join(";");

  useEffect(() => {
    if (points.length === 0) {
      map.setView(NEPAL_CENTRE, NEPAL_ZOOM, AT_ONCE);
    } else if (points.length === 1) {
      map.setView(points[0], 14, AT_ONCE);
    } else {
      map.fitBounds(points, { padding: [40, 40], maxZoom: 15, ...AT_ONCE });
    }
    // key changes only when the markers change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);

  return null;
}

// Darkens a tag. Not a new icon: that would replace the tag under the mouse and end the pointing
function useActiveTag(active) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current?.getElement();
    if (!element) return;
    if (active) element.dataset.active = "";
    else delete element.dataset.active;
    ref.current.setZIndexOffset(active ? 1000 : 0);
  }, [active]);
  return ref;
}

function PriceTag({ listing, active, onActive, onChoose }) {
  const ref = useActiveTag(active);
  const [icon] = useState(() => priceIcon(listing));

  return (
    <Marker
      ref={ref}
      position={[listing.lat, listing.lng]}
      icon={icon}
      title={`${listing.title}, ${formatPrice(listing.price, listing.type)}`}
      riseOnHover
      eventHandlers={{
        mouseover: () => onActive(listing.id),
        mouseout: () => onActive(null),
        click: () => onChoose(listing.id),
      }}
    >
      <Popup>
        <p className="font-semibold">{listing.title}</p>
        <p className="tabular-nums">{formatPrice(listing.price, listing.type)}</p>
        <Link
          to={buildRoute(ROUTES.LISTING, { id: listing.id })}
          className="link inline-flex min-h-11 items-center"
        >
          View this home
        </Link>
      </Popup>
    </Marker>
  );
}

// One tag for several homes that are close together
function SharedTag({ homes, place, active }) {
  const map = useMap();
  const ref = useActiveTag(active);
  const [icon] = useState(() => tagIcon(`${homes.length} homes`, TOGETHER));
  // The same address, or nearly: moving closer would never tell them apart, so they are listed
  const [onePlace] = useState(() => groupByPlace(homes, map, CLOSEST_ZOOM).length === 1);

  function moveCloser() {
    map.fitBounds(L.latLngBounds(homes.map((home) => [home.lat, home.lng])), {
      padding: [64, 64],
      maxZoom: CLOSEST_ZOOM,
      ...AT_ONCE,
    });
    map.getContainer().focus({ preventScroll: true }); // the pressed tag is gone
  }

  return (
    <Marker
      ref={ref}
      position={place}
      icon={icon}
      title={`${homes.length} homes close together`}
      riseOnHover
      eventHandlers={onePlace ? undefined : { click: moveCloser }}
    >
      {onePlace && (
        <Popup>
          <ul>
            {homes.map((home) => (
              <li key={home.id}>
                <Link
                  to={buildRoute(ROUTES.LISTING, { id: home.id })}
                  className="link inline-flex min-h-11 items-center"
                >
                  {home.title}, {formatPrice(home.price, home.type)}
                </Link>
              </li>
            ))}
          </ul>
        </Popup>
      )}
    </Marker>
  );
}

// Every home's tag, put together again after each change of the zoom
function Tags({ listings, active, onActive, onChoose }) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  return groupByPlace(listings, map, zoom).map(({ homes, at }) =>
    homes.length === 1 ? (
      <PriceTag
        key={homes[0].id}
        listing={homes[0]}
        active={active === homes[0].id}
        onActive={onActive}
        onChoose={onChoose}
      />
    ) : (
      <SharedTag
        key={homes.map((home) => home.id).join("-")}
        homes={homes}
        place={map.unproject(at, zoom)}
        active={homes.some((home) => home.id === active)}
      />
    ),
  );
}

export default function ResultsMap({ listings, loading }) {
  const [active, setActive] = useState(null); // the home pointed at, in the list or on the map
  const listRef = useRef(null);
  const located = listings.filter(
    (listing) => typeof listing.lat === "number" && typeof listing.lng === "number",
  );
  const points = located.map((listing) => [listing.lat, listing.lng]);
  const missing = listings.length - located.length;

  // A price tag was pressed: bring its home into the list's view. Only the list moves, not the page.
  function showInList(id) {
    const list = listRef.current;
    const row = list?.querySelector(`[data-home="${id}"]`);
    if (row) list.scrollTo({ top: row.offsetTop - list.offsetTop, behavior: "smooth" });
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-6">
      <div>
        <MapContainer
          center={NEPAL_CENTRE}
          zoom={NEPAL_ZOOM}
          scrollWheelZoom={false}
          className={`${MAP_HEIGHT} z-0 h-[60vh] min-h-96 w-full rounded-md border border-border`}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitToMarkers points={points} />
          <Tags listings={located} active={active} onActive={setActive} onChoose={showInList} />
        </MapContainer>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-sm bg-primary" /> With a 3D tour
          </span>
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-sm border border-control bg-surface" /> Without a tour
          </span>
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-sm bg-ink" /> Several homes close together
          </span>
          {missing > 0 && (
            <span>
              {missing === 1 ? "1 home has" : `${missing} homes have`} no place on the map.
            </span>
          )}
        </div>
      </div>
      <ul
        ref={listRef}
        aria-label="Homes on the map"
        aria-busy={loading}
        className={`${MAP_HEIGHT} divide-y divide-border border-y border-border max-lg:mt-6 lg:overflow-y-auto`}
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
