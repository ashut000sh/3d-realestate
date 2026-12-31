// The green pin on our maps: <Marker position={[lat, lng]} icon={MAP_PIN} />
// Leaflet draws its markers from HTML text, so the site's colour classes go in as text too.
import L from "leaflet";

export const MAP_PIN = L.divIcon({
  className: "",
  iconSize: [30, 38],
  iconAnchor: [15, 36],
  html:
    '<svg aria-hidden="true" width="30" height="38" viewBox="0 0 30 38"><path d="M15 37s12-11.3 12-21A12 12 0 0 0 3 16c0 9.7 12 21 12 21Z" ' +
    'class="fill-primary stroke-surface" stroke-width="2"/><circle cx="15" cy="16" r="4.5" class="fill-surface"/></svg>',
});
