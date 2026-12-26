// <MapName label="Map of the area" />   Inside a MapContainer: tells a screen reader what the map is.
// (MapContainer itself passes no aria-label on, and the map can be moved with the arrow keys.)
import { useEffect } from "react";
import { useMap } from "react-leaflet";

export default function MapName({ label }) {
  const map = useMap();
  useEffect(() => {
    const box = map.getContainer();
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", label);
  }, [map, label]);
  return null;
}
