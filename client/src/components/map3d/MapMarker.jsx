// Something of ours at a point of a <Map3D>: a price tag, a pin, a button.
// <MapMarker lat={27.7} lng={85.3} anchor="bottom" above={5}><button>...</button></MapMarker>
// above: which marker lies on top of another one. anchor: the side that touches the point.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Marker } from "maplibre-gl";
import { useMap3D } from "./mapContext.js";

export default function MapMarker({ lat, lng, anchor = "center", above = 0, children }) {
  const { map } = useMap3D();
  const [element] = useState(() => document.createElement("div"));
  const markerRef = useRef(null);

  useEffect(() => {
    // A press on the marker is not a press on the map under it
    const stop = (event) => event.stopPropagation();
    element.addEventListener("click", stop);
    element.addEventListener("dblclick", stop);
    const marker = new Marker({ element, anchor, opacityWhenCovered: "1" })
      .setLngLat([lng, lat])
      .addTo(map);
    element.removeAttribute("aria-label"); // "Map marker": what is inside says it better
    markerRef.current = marker;
    return () => {
      marker.remove();
      element.removeEventListener("click", stop);
      element.removeEventListener("dblclick", stop);
    };
  }, [map, element, anchor, lat, lng]);

  useEffect(() => {
    markerRef.current.getElement().style.zIndex = above;
  }, [map, element, anchor, lat, lng, above]);

  return createPortal(children, element);
}
