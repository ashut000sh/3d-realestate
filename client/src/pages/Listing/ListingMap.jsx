// Map for the Listing page. Owner: M3.
// <ListingMap lat lng />                    the home only
// <ListingMap lat lng places={[...]} />     plus small category markers for nearby places
//                                           and a faint ring showing the search radius
// Walking routes (optional):
//   route={{ coordinates: [[lat, lng], ...] }}  draws the route, animated along the path
//   destination={{ lat, lng }}                   a pin at the end
//   onPlaceClick(place) / onMapClick({ lat, lng }) pick where to walk to
//   overlay={<RouteCard ... />}                  shown over the top-right corner of the map
import { useEffect } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { NEARBY } from "@realestate/shared";
import { ICON_PATHS } from "../../components/Icon.jsx";
import MapName from "../../components/MapName.jsx";
import { MAP_PIN } from "../../utils/mapPin.js";
import { CATEGORY_BY_KEY, formatDistance, walkTime } from "./nearbyCategories.js";

const DRAW_MS = 800;

// Leaflet draws its markers from HTML text, so the site's classes go in as text too
const svgIcon = (name, size) =>
  `<svg aria-hidden="true" class="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ` +
  `stroke-linecap="round" stroke-linejoin="round"><path vector-effect="non-scaling-stroke" d="${ICON_PATHS[name]}"/></svg>`;
const round = (size, colors) =>
  `flex ${size} items-center justify-center rounded-full border-2 border-surface shadow-lift ${colors}`;

const HOME_ICON = L.divIcon({
  className: "",
  iconSize: [44, 44],
  iconAnchor: [22, 22],
  html: `<div class="${round("h-11 w-11", "bg-void text-white")}">${svgIcon("home", "h-6 w-6")}</div>`,
});

// Route start: a gold dot
const START_ICON = L.divIcon({
  className: "",
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  html: `<div class="${round("h-4.5 w-4.5", "bg-accent")}"></div>`,
});

// One small round marker per category, made once. The icon says what it is.
const placeIcons = {};
function placeIcon(category) {
  placeIcons[category] ??= L.divIcon({
    className: "",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<div class="${round("h-7 w-7", "bg-primary text-on-ink")}">${svgIcon(CATEGORY_BY_KEY[category]?.icon ?? "pin", "h-4 w-4")}</div>`,
  });
  return placeIcons[category];
}

// Zooms so the whole search radius fits. Not animated: Leaflet throws an error when the page is
// left in the middle of a zoom.
function FitRadius({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    // The circle and the route line are only drawings: screen readers skip them
    map.getPanes().overlayPane.setAttribute("aria-hidden", "true");
    map.fitBounds(L.latLng(lat, lng).toBounds(NEARBY.RADIUS_METERS * 2), {
      padding: [8, 8],
      animate: false,
    });
  }, [map, lat, lng]);
  return null;
}

// Clicks on empty map = "walk to this point"
function MapClicks({ onMapClick }) {
  useMapEvents({ click: (event) => onMapClick({ lat: event.latlng.lat, lng: event.latlng.lng }) });
  return null;
}

// The walking route: fit it in view, then draw it along the path (stroke-dashoffset).
// Plain Leaflet (not <Polyline>) so we can reach the SVG path and time the animation.
function RouteLine({ coordinates }) {
  const map = useMap();

  useEffect(() => {
    if (!coordinates?.length) return undefined;
    const line = L.polyline(coordinates, {
      className: "stroke-primary",
      weight: 6,
      opacity: 0.95,
      lineCap: "round",
      lineJoin: "round",
      interactive: false,
    });
    // Fit first, without a zoom animation: a zoom redraws the path and would break the dashes.
    // Leave room for the route card over the top of the map (it is full width on phones).
    const narrow = map.getSize().x < 560;
    map.fitBounds(line.getBounds(), {
      paddingTopLeft: narrow ? [28, 140] : [48, 48],
      paddingBottomRight: narrow ? [28, 36] : [300, 48],
      maxZoom: 17,
      animate: false,
    });
    line.addTo(map);

    const path = line.getElement();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer = 0;
    if (path && !still && typeof path.getTotalLength === "function") {
      const length = path.getTotalLength();
      path.style.strokeDasharray = `${length}`;
      path.style.strokeDashoffset = `${length}`;
      path.getBoundingClientRect(); // apply the start state before animating
      path.style.transition = `stroke-dashoffset ${DRAW_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`;
      path.style.strokeDashoffset = "0";
      // Afterwards drop the dashes, so zooming (which changes the path length) can't cut the line
      timer = window.setTimeout(() => {
        path.style.transition = "";
        path.style.strokeDasharray = "";
        path.style.strokeDashoffset = "";
      }, DRAW_MS + 50);
    }

    return () => {
      window.clearTimeout(timer);
      line.remove();
    };
  }, [map, coordinates]);

  return null;
}

export default function ListingMap({
  lat,
  lng,
  places,
  route,
  destination,
  onPlaceClick,
  onMapClick,
  overlay,
}) {
  const showNearby = Array.isArray(places);
  const start = route?.coordinates?.[0];
  return (
    // z-0: the map's own layers stay below the header and the pop-ups
    <div className="relative z-0 overflow-hidden rounded-hero shadow-soft">
      <MapContainer
        center={[lat, lng]}
        zoom={15}
        scrollWheelZoom={false}
        className={`w-full ${showNearby ? "h-[26rem] lg:h-[40rem]" : "h-72 lg:h-[40rem]"} ${onMapClick ? "cursor-crosshair" : ""}`}
      >
        <MapName
          label={showNearby ? "Map with the home and places near it" : "Map with the home"}
        />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {showNearby && (
          <>
            <Circle
              center={[lat, lng]}
              radius={NEARBY.RADIUS_METERS}
              pathOptions={{
                className: "fill-primary stroke-primary",
                weight: 1,
                opacity: 0.4,
                fillOpacity: 0.04,
              }}
            />
            <FitRadius lat={lat} lng={lng} />
            {places.map((p) => (
              <Marker
                key={p.id ?? `${p.category}-${p.lat}-${p.lng}`}
                position={[p.lat, p.lng]}
                icon={placeIcon(p.category)}
                // While a route is shown, other places fade so the green line stays readable
                opacity={route ? 0.35 : 1}
                title={p.name}
                eventHandlers={onPlaceClick ? { click: () => onPlaceClick(p) } : undefined}
              >
                {!onPlaceClick && (
                  <Popup>
                    <p className="font-semibold">{p.name}</p>
                    <p>
                      {CATEGORY_BY_KEY[p.category]?.one}, {formatDistance(p.distanceMeters)},{" "}
                      {walkTime(p.distanceMeters)}
                    </p>
                  </Popup>
                )}
              </Marker>
            ))}
          </>
        )}
        {onMapClick && <MapClicks onMapClick={onMapClick} />}
        {route?.coordinates?.length > 0 && <RouteLine coordinates={route.coordinates} />}
        {start && (
          <Marker position={start} icon={START_ICON} interactive={false} zIndexOffset={900} />
        )}
        {destination && (
          <Marker
            position={[destination.lat, destination.lng]}
            icon={MAP_PIN}
            interactive={false}
            zIndexOffset={1100}
          />
        )}
        <Marker position={[lat, lng]} icon={HOME_ICON} title="This home" zIndexOffset={1000} />
      </MapContainer>
      {/* Above Leaflet's panes (400-700) and controls (800+), away from the attribution */}
      {overlay && (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[1000] flex justify-end">
          <div className="pointer-events-auto w-full max-w-68">{overlay}</div>
        </div>
      )}
    </div>
  );
}
