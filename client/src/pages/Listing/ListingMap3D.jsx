// The map of the Listing page in 3D: the home, the places near it and the walking route. It takes the
// same as ListingMap.jsx, the flat map for browsers that cannot draw this one (onFail).
import { useEffect } from "react";
import { NEARBY } from "@realestate/shared";
import Icon from "../../components/Icon.jsx";
import Map3D from "../../components/map3d/Map3D.jsx";
import MapMarker from "../../components/map3d/MapMarker.jsx";
import {
  boundsOf,
  circleShape,
  lineShape,
  partOfLine,
  whenReady,
} from "../../components/map3d/camera.js";
import { useMap3D } from "../../components/map3d/mapContext.js";
import { FIRST_LABEL } from "../../components/map3d/mapStyle.js";
import { CATEGORY_BY_KEY } from "./nearbyCategories.js";

const DRAW_MS = 900;
const HOME_ZOOM = 16; // the streets around the home; the places further away lie behind

// Comes down to the home as soon as the map is in sight
function ArriveAt({ lat, lng }) {
  const { map, view } = useMap3D();
  useEffect(() => {
    let stop = () => {};
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const come = { center: [lng, lat], zoom: HOME_ZOOM, ...view(), duration: 2200 };
        stop = whenReady(map, () => map.easeTo(come));
      },
      { threshold: 0.3 },
    );
    observer.observe(map.getContainer());
    return () => {
      observer.disconnect();
      stop();
    };
  }, [map, view, lat, lng]);
  return null;
}

// A faint ring around the area in which places are looked for
function SearchRing({ lat, lng }) {
  const { map } = useMap3D();
  useEffect(() => {
    const add = () => {
      map.addSource("ring", {
        type: "geojson",
        data: circleShape({ lat, lng }, NEARBY.RADIUS_METERS),
      });
      const line = { "line-color": "#ffb01f", "line-width": 1.5, "line-opacity": 0.9 };
      map.addLayer({ id: "ring", type: "line", source: "ring", paint: line }, "buildings");
    };
    const stop = whenReady(map, add);
    return () => {
      stop();
      if (!map.style || !map.getLayer("ring")) return;
      map.removeLayer("ring");
      map.removeSource("ring");
    };
  }, [map, lat, lng]);
  return null;
}

// Clicks on the empty map = "walk to this point"
function MapClicks({ onMapClick }) {
  const { map } = useMap3D();
  useEffect(() => {
    const canvas = map.getCanvas();
    const choose = ({ lngLat }) => onMapClick({ lat: lngLat.lat, lng: lngLat.lng });
    canvas.style.cursor = "crosshair";
    map.on("click", choose);
    return () => {
      canvas.style.cursor = "";
      map.off("click", choose);
    };
  }, [map, onMapClick]);
  return null;
}

// The walking route: the whole of it comes into view, then it is drawn along the way. The buildings
// turn to glass meanwhile, so that the narrow lanes behind them can be seen.
function RouteLine({ coordinates }) {
  const { map, view } = useMap3D();
  useEffect(() => {
    if (!coordinates?.length) return undefined;
    const line = coordinates.map(([lat, lng]) => [lng, lat]);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const stop = whenReady(map, () => {
      map.addSource("route", { type: "geojson", data: lineShape(partOfLine(line, 0)) });
      const layout = { "line-cap": "round", "line-join": "round" };
      const layer = (id, color, width) => ({
        id,
        type: "line",
        source: "route",
        layout,
        paint: { "line-color": color, "line-width": width },
      });
      map.addLayer(layer("route-edge", "#08110f", 9), FIRST_LABEL);
      map.addLayer(layer("route", "#ffb01f", 5.5), FIRST_LABEL);
      map.setPaintProperty("buildings", "fill-extrusion-opacity", 0.45);
      // Room for the route card over the top of the map (it is full width on phones)
      const narrow = map.getContainer().clientWidth < 560;
      map.fitBounds(boundsOf(coordinates.map(([lat, lng]) => ({ lat, lng }))), {
        padding: narrow
          ? { top: 150, right: 64, bottom: 48, left: 28 }
          : { top: 72, right: 310, bottom: 72, left: 56 },
        maxZoom: 16.5,
        ...view(),
        duration: 1100,
      });
      const start = performance.now() + (calm ? 0 : 500);
      const draw = (now) => {
        const part = calm ? 1 : Math.min(1, Math.max(0, (now - start) / DRAW_MS));
        map.getSource("route")?.setData(lineShape(partOfLine(line, 1 - (1 - part) ** 3)));
        if (part < 1) frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
    });
    return () => {
      stop();
      cancelAnimationFrame(frame);
      if (!map.style || !map.getLayer("route")) return;
      map.removeLayer("route");
      map.removeLayer("route-edge");
      map.removeSource("route");
      map.setPaintProperty("buildings", "fill-extrusion-opacity", 1);
    };
  }, [map, view, coordinates]);
  return null;
}

// A pin with a stem, so that it stands above the roofs and still shows the exact point
function Pin({ icon, name, colors }) {
  return (
    <span className="flex flex-col items-center" title={name}>
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-full border-2 border-surface shadow-lift ${colors}`}
      >
        <Icon name={icon} className="h-6 w-6" />
        <span className="sr-only">{name}</span>
      </span>
      <span className="h-7 w-0.75 bg-void ring-1 ring-white" />
      <span className="-mt-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-void" />
    </span>
  );
}

function PlaceMarker({ place, faint, onClick }) {
  const { icon = "pin", one } = CATEGORY_BY_KEY[place.category] ?? {};
  return (
    <button
      type="button"
      title={place.name}
      aria-label={`${place.name}, ${one ?? "place"}: show the walking route`}
      onClick={() => onClick(place)}
      // The round sign is small, what can be pressed is 44 pixels wide
      className={`relative flex h-7 w-7 items-center justify-center rounded-full border-2 border-surface bg-primary text-on-ink shadow-lift transition before:absolute before:-inset-2 hover:scale-115 ${faint ? "opacity-35" : ""}`}
    >
      <Icon name={icon} className="h-4 w-4" />
    </button>
  );
}

export default function ListingMap3D({
  lat,
  lng,
  places,
  route,
  destination,
  onPlaceClick,
  onMapClick,
  overlay,
  onFail,
}) {
  const start = route?.coordinates?.[0];
  return (
    <div className="relative z-0">
      <Map3D
        label="Map with the home and places near it"
        start={{ center: [lng, lat], zoom: HOME_ZOOM - 1.5 }}
        onFail={onFail}
        className="h-[26rem] rounded-hero shadow-soft lg:h-[40rem]"
      >
        <ArriveAt lat={lat} lng={lng} />
        <SearchRing lat={lat} lng={lng} />
        <MapClicks onMapClick={onMapClick} />
        {places.map((place) => (
          <MapMarker
            key={place.id ?? `${place.category}-${place.lat}-${place.lng}`}
            lat={place.lat}
            lng={place.lng}
          >
            <PlaceMarker place={place} faint={Boolean(route)} onClick={onPlaceClick} />
          </MapMarker>
        ))}
        {route?.coordinates?.length > 0 && <RouteLine coordinates={route.coordinates} />}
        {start && (
          <MapMarker lat={start[0]} lng={start[1]} above={2}>
            <span className="block h-4.5 w-4.5 rounded-full border-2 border-surface bg-accent shadow-lift" />
          </MapMarker>
        )}
        {destination && (
          <MapMarker lat={destination.lat} lng={destination.lng} anchor="bottom" above={4}>
            <Pin icon="flag" name="End of the walk" colors="bg-accent text-void" />
          </MapMarker>
        )}
        <MapMarker lat={lat} lng={lng} anchor="bottom" above={3}>
          <Pin icon="home" name="This home" colors="bg-void text-white" />
        </MapMarker>
      </Map3D>
      {/* Above the map's markers and buttons */}
      {overlay && (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex justify-end">
          <div className="pointer-events-auto w-full max-w-68">{overlay}</div>
        </div>
      )}
    </div>
  );
}
