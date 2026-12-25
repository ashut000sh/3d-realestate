// The flat map of the results (Leaflet + OpenStreetMap), for browsers that cannot draw the 3D map
// (ResultsMap3D.jsx). Both take the same. One price tag per home.
// Homes whose tags would cover each other share one ("6 homes"): pressing it moves the map closer.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import MapName from "../../components/MapName.jsx";
import Photo from "../../components/Photo.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { formatCompactPrice, formatPrice } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";
import { CLOSEST_ZOOM, NEPAL, groupByPlace, tagColors, TAG, TOGETHER, typePoint } from "./tags.js";

const tagIcon = (text, colours) =>
  L.divIcon({
    className: "group/tag",
    iconSize: null,
    html: `<div class="-translate-x-1/2 -translate-y-full tabular-nums ${TAG} ${colours}">${text}</div>`,
  });
const priceIcon = (listing) =>
  tagIcon(
    `<span class="${typePoint(listing.type)}"></span>${formatCompactPrice(listing.price)}`,
    tagColors(listing),
  );

// Where a tag lies on the screen at this zoom
const placeOn = (map, zoom) => (listing) => map.project([listing.lat, listing.lng], zoom);

const NEPAL_CENTRE = [NEPAL.lat, NEPAL.lng];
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
  const [onePlace] = useState(() => groupByPlace(homes, placeOn(map, CLOSEST_ZOOM)).length === 1);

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

  return groupByPlace(listings, placeOn(map, zoom)).map(({ homes, at }) =>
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
        place={map.unproject([at.x, at.y], zoom)}
        active={homes.some((home) => home.id === active)}
      />
    ),
  );
}

export default function ResultsMapFlat({
  listings,
  points,
  active,
  onActive,
  onChoose,
  className,
}) {
  return (
    <MapContainer
      center={NEPAL_CENTRE}
      zoom={NEPAL_ZOOM}
      scrollWheelZoom={false}
      className={`z-0 ${className}`}
    >
      <MapName label="Map with the homes you see in the list" />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Tags listings={listings} active={active} onActive={onActive} onChoose={onChoose} />
      {/* After Tags: they have to listen already when the map moves for the first time */}
      <FitToMarkers points={points.map(({ lat, lng }) => [lat, lng])} />
    </MapContainer>
  );
}
