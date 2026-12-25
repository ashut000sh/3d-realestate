// Small helpers for moving a <Map3D> and for shapes on it. Points are { lat, lng }.

// The smallest box around the points, as MapLibre wants it: [[west, south], [east, north]]
export function boundsOf(points) {
  const lngs = points.map((point) => point.lng);
  const lats = points.map((point) => point.lat);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}

const METRES_PER_DEGREE = 111320;

// A circle on the ground as a GeoJSON shape
export function circleShape({ lat, lng }, radiusMetres, corners = 96) {
  const high = radiusMetres / METRES_PER_DEGREE;
  const wide = high / Math.cos((lat * Math.PI) / 180);
  const ring = Array.from({ length: corners + 1 }, (_, i) => {
    const angle = (i / corners) * 2 * Math.PI;
    return [lng + wide * Math.cos(angle), lat + high * Math.sin(angle)];
  });
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } };
}

export const lineShape = (coordinates) => ({
  type: "Feature",
  properties: {},
  geometry: { type: "LineString", coordinates },
});

// The first part (0 to 1) of a line of [lng, lat] points, measured along it
export function partOfLine(line, part) {
  const steps = line.slice(1).map((to, i) => Math.hypot(to[0] - line[i][0], to[1] - line[i][1]));
  let left = part * steps.reduce((sum, step) => sum + step, 0);
  const drawn = [line[0]];
  for (const [i, step] of steps.entries()) {
    const [from, to] = [line[i], line[i + 1]];
    if (left <= step) {
      const share = step === 0 ? 1 : left / step;
      drawn.push([from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]);
      break;
    }
    drawn.push(to);
    left -= step;
  }
  return drawn.length > 1 ? drawn : [line[0], line[0]];
}

// Where a point lies on the tilted and turned screen, in pixels from any fixed place: enough to see
// which things cover each other
export function screenPlace({ lat, lng }, { zoom, pitch, bearing }) {
  const size = 512 * 2 ** zoom;
  const x = ((lng + 180) / 360) * size;
  const y = ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * size;
  const turn = (-bearing * Math.PI) / 180;
  return {
    x: x * Math.cos(turn) - y * Math.sin(turn),
    y: (x * Math.sin(turn) + y * Math.cos(turn)) * Math.cos((pitch * Math.PI) / 180),
  };
}

// Maps that have had their style and their first pictures. Before that a flight would stutter and own
// layers cannot be added. MapLibre says "load" only once, and later asks for new pictures all the time.
const READY = new WeakSet();
export const markReady = (map) => READY.add(map);

// Calls back as soon as the map is ready, now or later. Returns a function that stops waiting.
export function whenReady(map, callback) {
  if (READY.has(map)) {
    callback();
    return () => {};
  }
  map.once("load", callback);
  return () => map.off("load", callback);
}
