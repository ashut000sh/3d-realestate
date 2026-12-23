// The search results on a map (Leaflet + OpenStreetMap), with the same homes in a list beside it.
// Owner: M3. One price tag per listing that has lat/lng. The map zooms to fit them.
// Pointing at a home in the list darkens its price tag, and the other way round.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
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

const priceIcon = (listing) =>
  L.divIcon({
    className: "group/tag",
    iconSize: null,
    html: `<div class="inline-block -translate-x-1/2 -translate-y-full tabular-nums ${TAG} ${
      listing.hasTour ? WITH_TOUR : NO_TOUR
    }">${formatCompactPrice(listing.price)}</div>`,
  });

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

function PriceTag({ listing, active, onActive, onChoose }) {
  const ref = useRef(null);
  const [icon] = useState(() => priceIcon(listing));

  // Not a new icon: that would replace the tag under the mouse and end the pointing
  useEffect(() => {
    const element = ref.current?.getElement();
    if (!element) return;
    if (active) element.dataset.active = "";
    else delete element.dataset.active;
    ref.current.setZIndexOffset(active ? 1000 : 0);
  }, [active]);

  return (
    <Marker
      ref={ref}
      position={[listing.lat, listing.lng]}
      icon={icon}
      title={`${listing.title}, ${formatPrice(listing.price, listing.type)}`}
      riseOnHover // tags can lie on top of each other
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
          {located.map((listing) => (
            <PriceTag
              key={listing.id}
              listing={listing}
              active={active === listing.id}
              onActive={setActive}
              onChoose={showInList}
            />
          ))}
          <FitToMarkers points={points} />
        </MapContainer>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-sm bg-primary" /> With a 3D tour
          </span>
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-sm border border-control bg-surface" /> Without a tour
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
