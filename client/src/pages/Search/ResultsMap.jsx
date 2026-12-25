// The search results on a map (Leaflet + OpenStreetMap), with the same homes in a list beside it.
// Owner: M3. One price tag per listing that has lat/lng. The map zooms to fit them.
// Homes whose tags would cover each other share one ("6 homes"): pressing it moves the map closer.
// Pointing at a home in the list colours its price tag, and the other way round.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LISTING_TYPE } from "@realestate/shared";
import { TYPE_COLOR } from "../../components/ListingCard.jsx";
import MapName from "../../components/MapName.jsx";
import Photo from "../../components/Photo.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { LISTING_TYPE_LABEL, formatCompactPrice, formatPrice } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";
import ResultRow from "./ResultRow.jsx";

// Price tags instead of Leaflet's blue pins: a point in the colour of the type (as on the cards),
// dark when the home has a 3D tour.
// data-active is set on the tag's wrapper, see PriceTag.
const TAG =
  "inline-flex origin-bottom items-center gap-1.5 rounded-full py-1.5 pr-3 pl-2.5 text-xs font-semibold whitespace-nowrap shadow-lift ring-1 transition-[background-color,color,scale] group-data-active/tag:scale-120 group-data-active/tag:bg-brass group-data-active/tag:text-void";
const WITH_TOUR = "bg-void text-white ring-white/25";
const NO_TOUR = "bg-surface text-ink ring-ink/15";
const TOGETHER = "bg-primary pl-3 text-on-ink ring-white/25";
const point = (type) =>
  `<span class="h-2 w-2 rounded-full ring-1 ring-white/70 ${TYPE_COLOR[type]}"></span>`;

const tagIcon = (text, colours) =>
  L.divIcon({
    className: "group/tag",
    iconSize: null,
    html: `<div class="-translate-x-1/2 -translate-y-full tabular-nums ${TAG} ${colours}">${text}</div>`,
  });
const priceIcon = (listing) =>
  tagIcon(
    point(listing.type) + formatCompactPrice(listing.price),
    listing.hasTour ? WITH_TOUR : NO_TOUR,
  );

// The room one tag needs on the map, in pixels
const TAG_SIZE = { x: 100, y: 36 };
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
const MAP_HEIGHT = "lg:h-[max(32rem,calc(100dvh-var(--spacing-header)-1rem))]";

// Centre of Nepal, used when there are no results to show
const NEPAL_CENTRE = [28.1, 84.1];
const NEPAL_ZOOM = 7;

// Without the zoom animation: Leaflet throws an error when the map closes in the middle of one
const AT_ONCE = { animate: false };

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
function RegionButtons({ regions, total, chosen, onChoose }) {
  if (regions.length < 2) return null;
  return (
    <div
      role="group"
      aria-label="Places on the map"
      className="scroll-row absolute top-3 right-3 left-16 z-[500] flex gap-1.5 overflow-x-auto"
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
      // Room for the buttons above and the legend below
      map.fitBounds(points, {
        paddingTopLeft: [48, 104],
        paddingBottomRight: [48, 72],
        maxZoom: 15,
        ...AT_ONCE,
      });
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
      <Popup minWidth={240} maxWidth={240}>
        <Photo
          src={mediaUrl(listing.coverImageUrl)}
          alt=""
          className="mb-3 aspect-16/10 w-full rounded-photo object-cover"
        />
        <p className="text-base font-semibold tabular-nums">
          {formatPrice(listing.price, listing.type)}
        </p>
        <p>{listing.title}</p>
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
  // Most homes in one place: the map starts there, so that their prices show at once
  const regions = regionsOf(located);
  const first = regions[0]?.homes.length > located.length / 2 ? regions[0].name : ALL_REGIONS;
  const key = located.map((listing) => listing.id).join(",");
  const [choice, setChoice] = useState({ key: null, name: null }); // kept until the results change
  const region = choice.key === key ? choice.name : first;
  const inView = regions.find(({ name }) => name === region)?.homes ?? located;
  const points = inView.map((listing) => [listing.lat, listing.lng]);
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
        <MapContainer
          center={NEPAL_CENTRE}
          zoom={NEPAL_ZOOM}
          scrollWheelZoom={false}
          className={`${MAP_HEIGHT} z-0 h-[62svh] min-h-96 w-full rounded-hero shadow-soft`}
        >
          <MapName label="Map with the homes you see in the list" />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Tags listings={located} active={active} onActive={setActive} onChoose={showInList} />
          {/* After Tags: they have to listen already when the map moves for the first time */}
          <FitToMarkers points={points} />
        </MapContainer>
        <RegionButtons
          regions={regions}
          total={located.length}
          chosen={region}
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
