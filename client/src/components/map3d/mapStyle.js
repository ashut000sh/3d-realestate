// How the 3D map looks, for MapLibre: photos from the air, or drawn in the site's own calm colours.
// Both looks have a light and a dark side, and the same layers: a look only hides some of them.
// Data:
//   OpenFreeMap  roads, water, woods, names and buildings with their height (from OpenStreetMap)
//   Terrain Tiles on AWS  the height of the land: hills and mountains are real
//   Esri World Imagery  the photos. With VITE_ESRI_KEY in client/.env they come from Esri's address
//     for accounts (docs/SETUP.md), otherwise from its open one
// Heights of buildings: from OpenStreetMap where somebody gave the storeys, otherwise a low house.
const TILES = "https://tiles.openfreemap.org";
const TERRAIN = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
const CREDIT_TERRAIN =
  '<a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a>';
const ESRI_KEY = import.meta.env.VITE_ESRI_KEY;
const PHOTOS = "arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const PHOTO = ESRI_KEY
  ? `https://ibasemaps-api.arcgis.com/${PHOTOS}?token=${ESRI_KEY}`
  : `https://server.arcgisonline.com/${PHOTOS.replace("arcgis", "ArcGIS")}`;
const PHOTO_SHARP = 18; // closer photos exist for the Kathmandu valley only
const CREDIT_PHOTO =
  'Powered by <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>, Vantor, Earthstar Geographics, and the GIS User Community';

const LIGHT = {
  ground: "#e6eae5",
  built: "#e0e5e0",
  field: "#e2ead3",
  grass: "#cbe0c4",
  wood: "#b4d1b5",
  water: "#9cc8e0",
  road: "#ffffff",
  roadEdge: "#c3cdc8",
  path: "#ffffff",
  border: "#8f9b97",
  low: "#f7f1e6",
  middle: "#efdcc4",
  high: "#dfb995",
  label: "#4a5652",
  place: "#08110f",
  halo: "#ffffff",
  shade: "#53645d",
  shine: "#ffffff",
  sky: "#9cc4e4",
  horizon: "#eaf1f4",
  fog: "#eef2f2",
  sun: 0.36,
};
const DARK = {
  ground: "#141d1a",
  built: "#18221f",
  field: "#17231d",
  grass: "#182820",
  wood: "#1a2f25",
  water: "#15323f",
  road: "#33423d",
  roadEdge: "#101816",
  path: "#2a3733",
  border: "#5c6b66",
  low: "#2f3d38",
  middle: "#3f4d45",
  high: "#5d5f4d",
  label: "#a9b6b0",
  place: "#dde4e0",
  halo: "#0f1714",
  shade: "#050a09",
  shine: "#3d4d47",
  sky: "#0a1413",
  horizon: "#22312d",
  fog: "#18231f",
  sun: 0.3,
};
// Over the photos: white names, houses in the colour of plaster
const OVER_PHOTO = {
  low: "#dccfbb",
  middle: "#d8c3a6",
  high: "#cfa988",
  road: "#ffffff",
  border: "#ffffff",
  label: "#ffffff",
  place: "#ffffff",
  halo: "rgba(8, 17, 15, 0.8)",
  sky: "#4f93d2",
  horizon: "#d9e8f2",
  fog: "#d5e1e8",
  sun: 0.5,
};
const OVER_DARK_PHOTO = {
  low: "#6e675c",
  middle: "#776e60",
  high: "#857a69",
  road: "#ffffff",
  border: "#ffffff",
  label: "#e6ebe8",
  place: "#ffffff",
  halo: "rgba(8, 17, 15, 0.85)",
};
const colorsOf = (dark, photo) => ({
  ...(dark ? DARK : LIGHT),
  ...(photo && (dark ? OVER_DARK_PHOTO : OVER_PHOTO)),
});
const ON_PHOTO = { small: 0.16, middle: 0.3, big: 0.42 }; // the photo itself shows the roads
const DRAWN_ONLY = new Set([
  "built",
  "field",
  "grass",
  "wood",
  "park",
  "shades",
  "water",
  "river",
  "path",
  "small-edge",
  "middle-edge",
  "big-edge",
]);

// The own layers of a page (a route, a circle) go under the names
export const FIRST_LABEL = "road-name";

const NAME = ["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]];
// Far away the data has buildings without a height: without a number they would be drawn black
const HEIGHT = ["coalesce", ["get", "render_height"], 5];
const is = (key, ...values) => ["match", ["get", key], values, true, false];
// [zoom, value, zoom, value, ...]: grows evenly in between
const grow = (...stops) => ["interpolate", ["exponential", 1.5], ["zoom"], ...stops];
const BIG = ["motorway", "trunk", "primary"];
const MIDDLE = ["secondary", "tertiary"];
const SMALL = ["minor", "service"];

// photo: photos from the air instead of the drawn map. flat: seen from straight above, where the photo
// shows the real roofs. glass: the houses let a route behind them be seen
export function mapStyle(dark, { photo = false, flat = false, glass = false } = {}) {
  const c = colorsOf(dark, photo);
  const hidden = (id) =>
    photo ? DRAWN_ONLY.has(id) || (flat && id === "buildings") : id === "photo";
  const fill = (id, layer, color, filter, more) => ({
    id,
    type: "fill",
    source: "free",
    "source-layer": layer,
    ...(filter && { filter }),
    paint: { "fill-color": color, "fill-antialias": false },
    ...more,
  });
  const road = (id, kinds, color, width, minzoom) => ({
    id,
    type: "line",
    source: "free",
    "source-layer": "transportation",
    minzoom,
    filter: is("class", ...kinds),
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": color,
      "line-width": width,
      "line-opacity": photo ? (ON_PHOTO[id] ?? 1) : 1,
    },
  });
  const label = (id, layer, filter, layout, color, minzoom, maxzoom = 24) => ({
    id,
    type: "symbol",
    source: "free",
    "source-layer": layer,
    minzoom,
    maxzoom,
    ...(filter && { filter }),
    layout: {
      "text-field": NAME,
      "text-font": ["Noto Sans Regular"],
      "text-padding": 6,
      ...layout,
    },
    paint: { "text-color": color, "text-halo-color": c.halo, "text-halo-width": 1.6 },
  });

  const style = {
    version: 8,
    glyphs: `${TILES}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      free: { type: "vector", url: `${TILES}/planet` },
      land: {
        type: "raster-dem",
        tiles: [TERRAIN],
        encoding: "terrarium",
        tileSize: 256,
        maxzoom: 12,
        attribution: CREDIT_TERRAIN,
      },
      photo: {
        type: "raster",
        tiles: [PHOTO],
        tileSize: 256,
        maxzoom: PHOTO_SHARP,
        attribution: CREDIT_PHOTO,
      },
      // The same once more: MapLibre wants the shades and the shape of the land from two sources
      shades: {
        type: "raster-dem",
        tiles: [TERRAIN],
        encoding: "terrarium",
        tileSize: 256,
        maxzoom: 12,
      },
    },
    terrain: { source: "land", exaggeration: 1.5 },
    sky: {
      "sky-color": c.sky,
      "horizon-color": c.horizon,
      "fog-color": c.fog,
      "sky-horizon-blend": 0.6,
      "horizon-fog-blend": 0.7,
      "fog-ground-blend": 0.75,
    },
    light: { anchor: "map", position: [1.4, 215, 42], color: "#ffffff", intensity: c.sun },
    layers: [
      { id: "ground", type: "background", paint: { "background-color": c.ground } },
      {
        id: "photo",
        type: "raster",
        source: "photo",
        paint: {
          "raster-fade-duration": 200,
          "raster-brightness-min": dark ? 0.02 : 0.07,
          "raster-brightness-max": dark ? 0.5 : 1,
          "raster-saturation": dark ? -0.35 : 0.08,
          "raster-contrast": 0.04,
        },
      },
      fill("built", "landuse", c.built, is("class", "residential", "commercial", "industrial")),
      fill("field", "landcover", c.field, is("class", "farmland")),
      fill("grass", "landcover", c.grass, is("class", "grass", "wetland")),
      fill("wood", "landcover", c.wood, is("class", "wood")),
      fill("park", "park", c.grass, null, { minzoom: 9 }),
      {
        id: "shades",
        type: "hillshade",
        source: "shades",
        paint: {
          "hillshade-shadow-color": c.shade,
          "hillshade-highlight-color": c.shine,
          "hillshade-accent-color": c.shade,
          "hillshade-exaggeration": [
            "interpolate",
            ["linear"],
            ["zoom"],
            6,
            0.4,
            12,
            0.32,
            15,
            0.12,
          ],
        },
      },
      fill("water", "water", c.water),
      {
        id: "river",
        type: "line",
        source: "free",
        "source-layer": "waterway",
        paint: { "line-color": c.water, "line-width": grow(8, 0.6, 14, 2.5, 18, 12) },
      },
      {
        id: "border",
        type: "line",
        source: "free",
        "source-layer": "boundary",
        filter: ["all", ["<=", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]],
        paint: {
          "line-color": c.border,
          "line-dasharray": [3, 2],
          "line-width": ["match", ["get", "admin_level"], 2, 1.4, 0.6],
        },
      },
      road("path", ["path", "track"], c.path, grow(14, 0.6, 18, 4), 14),
      road("small-edge", SMALL, c.roadEdge, grow(13, 0.8, 16, 6, 18, 17), 13),
      road("middle-edge", MIDDLE, c.roadEdge, grow(9, 0.8, 14, 6, 18, 25), 9),
      road("big-edge", BIG, c.roadEdge, grow(6, 1.2, 14, 9, 18, 33), 6),
      road("small", SMALL, c.road, grow(13, 0.5, 16, 4.4, 18, 14), 13),
      road("middle", MIDDLE, c.road, grow(9, 0.5, 14, 4.4, 18, 21), 9),
      road("big", BIG, c.road, grow(6, 0.8, 14, 6.6, 18, 28), 6),
      {
        id: "buildings",
        type: "fill-extrusion",
        source: "free",
        "source-layer": "building",
        minzoom: 13,
        filter: ["!=", ["get", "hide_3d"], true],
        paint: {
          "fill-extrusion-color": [
            "interpolate",
            ["linear"],
            HEIGHT,
            4,
            c.low,
            14,
            c.middle,
            32,
            c.high,
          ],
          // They rise out of the ground while the map comes closer
          "fill-extrusion-height": [
            "interpolate",
            ["linear"],
            ["zoom"],
            13,
            0,
            14.5,
            ["*", 1.15, ["max", 3.5, HEIGHT]],
          ],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-vertical-gradient": true,
          "fill-extrusion-opacity": glass ? 0.4 : photo ? 0.6 : 1,
        },
      },
      label(
        FIRST_LABEL,
        "transportation_name",
        is("class", ...BIG, ...MIDDLE, "minor"),
        { "symbol-placement": "line", "text-size": 12, "symbol-spacing": 420 },
        c.label,
        14.5,
      ),
      label(
        "peak-name",
        "mountain_peak",
        ["all", is("class", "peak", "volcano"), [">=", ["coalesce", ["get", "ele"], 0], 1500]],
        { "text-size": 12 },
        c.label,
        9,
        15,
      ),
      label(
        "quarter-name",
        "place",
        is("class", "suburb", "quarter", "neighbourhood", "village", "hamlet"),
        { "text-size": grow(11, 11, 16, 14), "text-max-width": 8 },
        c.label,
        11.5,
      ),
      label(
        "town-name",
        "place",
        is("class", "city", "town"),
        {
          "text-font": ["Noto Sans Bold"],
          "text-size": grow(6, 12, 13, 18),
          "symbol-sort-key": ["coalesce", ["get", "rank"], 99],
        },
        c.place,
        5.5,
        15,
      ),
    ],
  };
  const layers = style.layers.map((layer) => ({
    ...layer,
    layout: { ...layer.layout, visibility: hidden(layer.id) ? "none" : "visible" },
  }));
  return { ...style, layers };
}
