// What stands inside a <Map3D> gets the map from here.
// const { map, view } = useMap3D();   map: MapLibre's map. view(): { pitch, bearing } of 2D or 3D, for
//                                     every move of the camera: map.flyTo({ center, ...view() })
// seeThrough(true): the houses turn to glass, so that a route behind them can be seen; false: back
import { createContext, use } from "react";

export const MapContext = createContext(null);
export const useMap3D = () => use(MapContext);
