// Map of the search results (Leaflet + OpenStreetMap). Owner: M3.
// One price tag per listing that has lat/lng. The map zooms to fit them.
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { formatCompactPrice, formatPrice } from "../../utils/formatPrice.js";

// Price tags instead of Leaflet's blue pins. Green = the home has a 3D tour.
const TAG = "rounded-md border px-2 py-1 text-xs font-semibold whitespace-nowrap shadow-soft";
const WITH_TOUR = "border-primary bg-primary text-white";
const NO_TOUR = "border-control bg-surface text-text";

const priceIcon = (listing) =>
  L.divIcon({
    className: "",
    iconSize: null,
    html: `<div class="inline-block -translate-x-1/2 -translate-y-full tabular-nums ${TAG} ${
      listing.hasTour ? WITH_TOUR : NO_TOUR
    }">${formatCompactPrice(listing.price)}</div>`,
  });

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

export default function ResultsMap({ listings }) {
  const located = listings.filter(
    (listing) => typeof listing.lat === "number" && typeof listing.lng === "number",
  );
  const points = located.map((listing) => [listing.lat, listing.lng]);
  const missing = listings.length - located.length;

  return (
    <div>
      <MapContainer
        center={NEPAL_CENTRE}
        zoom={NEPAL_ZOOM}
        scrollWheelZoom={false}
        className="z-0 h-[min(70vh,44rem)] min-h-96 w-full rounded-card border border-border"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {located.map((listing) => (
          <Marker
            key={listing.id}
            position={[listing.lat, listing.lng]}
            icon={priceIcon(listing)}
            title={`${listing.title}, ${formatPrice(listing.price, listing.type)}`}
            riseOnHover // tags can lie on top of each other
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
            {missing === 1 ? "1 home has" : `${missing} homes have`} no place on the map. See the
            list.
          </span>
        )}
      </div>
    </div>
  );
}
