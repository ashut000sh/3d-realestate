// A map that can be tilted and turned: hills are real, buildings stand up (MapLibre, mapStyle.js).
// <Map3D label="Map with the home" start={{ center: [lng, lat], zoom: 13 }} className="h-96"
//        onFail={() => show the flat map}>
//   <MapMarker lat={27.7} lng={85.3}>anything</MapMarker>
// </Map3D>
// Mouse: drag moves, the right button turns and tilts. Finger: one moves, two zoom, turn and tilt.
// Keyboard: arrows move, + and - zoom, Shift and arrows turn and tilt. Buttons do the same.
// It opens tilted, with photos from the air. The visitor's choices are remembered: 2D or 3D, photo or
// drawn map. Where the photos do not come, the drawn map shows.
// onFail: called once when this browser cannot draw it or the map data does not come.
import { useEffect, useRef, useState } from "react";
import { AttributionControl, Map as MapLibreMap, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { useDark } from "../../utils/theme.js";
import Icon from "../Icon.jsx";
import { markReady } from "./camera.js";
import { MapContext } from "./mapContext.js";
import { mapStyle } from "./mapStyle.js";

setWorkerUrl(workerUrl);

const CREDIT_MS = 6000; // then the credits fold into their (i), as OpenStreetMap allows
const TILTED = { pitch: 56, bearing: -18 };
const FLAT = { pitch: 0, bearing: 0 };
const VIEW_KEY = "map-view"; // "2d" or "3d"
const LOOK_KEY = "map-look"; // "photo" or "map"
const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage is switched off
  }
};
const remember = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage is switched off: the choice holds until the page is left
  }
};
const PHOTOS_MISSED = 4; // so many failed and none came: the visitor gets the drawn map

// The new colours, with a page's own layers left where they are
const keepOwnLayers = (before, next) => {
  if (!before) return next;
  const byId = new Map(next.layers.map((layer) => [layer.id, layer]));
  return {
    ...next,
    sources: { ...before.sources, ...next.sources },
    layers: before.layers.map((layer) => byId.get(layer.id) ?? layer),
  };
};

export default function Map3D({ label, start, className = "", onFail, children }) {
  const box = useRef(null);
  const fail = useRef(onFail);
  const first = useRef(start); // only where it opens
  const dark = useDark();
  const [flat, setFlat] = useState(() => read(VIEW_KEY) === "2d");
  const flatNow = useRef(flat);
  const [photo, setPhoto] = useState(() => read(LOOK_KEY) !== "map");
  const [glass, setGlass] = useState(false); // houses one can look through, for a route
  const look = useRef({ dark, photo, flat, glass }); // as it is drawn now
  const [credits, setCredits] = useState(true); // they are open: the buttons make room
  const [place, setPlace] = useState(null); // { map, view, seeThrough }, once the map is there

  useEffect(() => {
    let map;
    let ready = false;
    let photoCame = false;
    let missed = 0;
    try {
      map = new MapLibreMap({
        container: box.current,
        style: mapStyle(look.current.dark, look.current),
        ...first.current,
        minZoom: 5,
        maxZoom: 18.5,
        maxPitch: 70,
        scrollZoom: false, // the wheel moves the page
        attributionControl: false,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        canvasContextAttributes: { antialias: window.devicePixelRatio < 2 },
        fadeDuration: 150,
        locale: { "Map.Title": label },
      });
    } catch {
      fail.current?.();
      return undefined;
    }
    map.addControl(new AttributionControl({ compact: true }), "bottom-right");
    const attribution = map.getContainer().querySelector(".maplibregl-ctrl-attrib");
    attribution?.addEventListener("toggle", () => setCredits(attribution.open));
    let fold;
    map.once("load", () => {
      ready = true;
      markReady(map);
      fold = setTimeout(() => {
        attribution?.removeAttribute("open");
        attribution?.classList.remove("maplibregl-compact-show");
      }, CREDIT_MS);
    });
    // Without its data the map would stay empty
    map.on("error", (event) => {
      if (!ready && event.sourceId === "free") fail.current?.();
      if (event.sourceId === "photo" && !photoCame && ++missed === PHOTOS_MISSED) setPhoto(false);
    });
    map.on("sourcedata", (event) => {
      if (event.sourceId === "photo" && event.tile) photoCame = true;
    });
    setPlace({ map, view: () => (flatNow.current ? FLAT : TILTED), seeThrough: setGlass });
    return () => {
      clearTimeout(fold);
      setPlace(null);
      map.remove();
    };
  }, [label]);

  useEffect(() => {
    const next = { dark, photo, flat, glass };
    if (!place || Object.keys(next).every((key) => next[key] === look.current[key])) return;
    look.current = next;
    place.map.setStyle(mapStyle(dark, next), { transformStyle: keepOwnLayers });
  }, [place, dark, photo, flat, glass]);

  function changeView() {
    const next = !flat;
    setFlat(next);
    flatNow.current = next;
    remember(VIEW_KEY, next ? "2d" : "3d");
    place?.map.easeTo({ ...(next ? FLAT : TILTED), duration: 900 });
  }

  function changeLook(next) {
    setPhoto(next);
    remember(LOOK_KEY, next ? "photo" : "map");
  }

  const above = `${credits ? "bottom-21" : "bottom-11"} motion-safe:transition-[bottom] duration-300`;
  const buttons = [
    { icon: "plus", name: "Zoom in", press: (map) => map.zoomIn() },
    { icon: "minus", name: "Zoom out", press: (map) => map.zoomOut() },
    {
      icon: "rotate",
      name: "Turn the map",
      press: (map) => map.easeTo({ bearing: map.getBearing() + 45, duration: 700 }),
    },
  ];

  return (
    <div className={`relative isolate overflow-hidden bg-subtle ${className}`}>
      <div ref={box} className="absolute! inset-0 h-full w-full" />
      {place && <MapContext value={place}>{children}</MapContext>}
      <div
        role="group"
        aria-label="Look of the map"
        className={`ios-glass absolute right-17 ${above} z-10 isolate flex rounded-full! p-1`}
      >
        {[
          { name: "Photo", on: photo },
          { name: "Map", on: !photo },
        ].map(({ name, on }) => (
          <button
            key={name}
            type="button"
            aria-pressed={on}
            onClick={() => changeLook(name === "Photo")}
            className="h-11 rounded-full px-4 text-sm font-semibold transition-colors hover:bg-ink/8 aria-pressed:bg-ink aria-pressed:text-on-ink"
          >
            {name}
          </button>
        ))}
      </div>
      <div
        role="group"
        aria-label="Move the map"
        className={`ios-glass absolute right-3 ${above} z-10 isolate flex w-12 flex-col items-center rounded-[1.5rem]! py-0.5`}
      >
        {buttons.map(({ icon, name, press }) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            title={name}
            onClick={() => place && press(place.map)}
            className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-ink/8"
          >
            <Icon name={icon} className="h-5 w-5" />
          </button>
        ))}
        <button
          type="button"
          onClick={changeView}
          aria-label={flat ? "Show the map in 3D" : "Show the map flat"}
          title={flat ? "Show the map in 3D" : "Show the map flat"}
          className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold transition-colors hover:bg-ink/8"
        >
          {flat ? "3D" : "2D"}
        </button>
      </div>
    </div>
  );
}
