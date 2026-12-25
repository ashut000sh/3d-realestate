// A map that can be tilted and turned: hills are real, buildings stand up (MapLibre, mapStyle.js).
// <Map3D label="Map with the home" start={{ center: [lng, lat], zoom: 13 }} className="h-96"
//        onFail={() => show the flat map}>
//   <MapMarker lat={27.7} lng={85.3}>anything</MapMarker>
// </Map3D>
// Mouse: drag moves, the right button turns and tilts. Finger: one moves, two zoom, turn and tilt.
// Keyboard: arrows move, + and - zoom, Shift and arrows turn and tilt. Buttons do the same.
// It opens tilted; the visitor's choice of 2D or 3D is remembered.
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
const KEY = "map-view";
const readFlat = () => {
  try {
    return localStorage.getItem(KEY) === "2d";
  } catch {
    return false; // storage is switched off
  }
};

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
  const drawnDark = useRef(dark);
  const [flat, setFlat] = useState(readFlat);
  const flatNow = useRef(flat);
  const [place, setPlace] = useState(null); // { map, view }, once the map is there

  useEffect(() => {
    let map;
    let ready = false;
    try {
      map = new MapLibreMap({
        container: box.current,
        style: mapStyle(drawnDark.current),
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
    let fold;
    map.once("load", () => {
      ready = true;
      markReady(map);
      fold = setTimeout(() => {
        const credits = map.getContainer().querySelector(".maplibregl-ctrl-attrib");
        credits?.removeAttribute("open");
        credits?.classList.remove("maplibregl-compact-show");
      }, CREDIT_MS);
    });
    // Without its data the map would stay empty
    map.on("error", (event) => {
      if (!ready && event.sourceId === "free") fail.current?.();
    });
    setPlace({ map, view: () => (flatNow.current ? FLAT : TILTED) });
    return () => {
      clearTimeout(fold);
      setPlace(null);
      map.remove();
    };
  }, [label]);

  useEffect(() => {
    if (!place || drawnDark.current === dark) return;
    drawnDark.current = dark;
    place.map.setStyle(mapStyle(dark), { transformStyle: keepOwnLayers });
  }, [place, dark]);

  function changeView() {
    const next = !flat;
    setFlat(next);
    flatNow.current = next;
    try {
      localStorage.setItem(KEY, next ? "2d" : "3d");
    } catch {
      // storage is switched off: the choice holds until the page is left
    }
    place?.map.easeTo({ ...(next ? FLAT : TILTED), duration: 900 });
  }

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
        aria-label="Move the map"
        className="ios-glass absolute right-3 bottom-11 z-10 isolate flex w-12 flex-col items-center rounded-[1.5rem]! py-0.5"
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
