// The four times of day of a 3D tour: where the sun is and what every light looks like then.
// Numbers only, no scene (tourLight.js puts them into the scene and blends from one to the next).
//
//   const look = lookAt("evening");                 // a look: plain numbers and THREE.Colors
//   blendLooks(from, to, 0.4, target);              // 40% of the way
//   directionTo(azimuth, altitude, northOffset);    // unit vector from the house to the sun
//
// The sun stands where it does over Nepal (about 27.7° north) in spring and autumn, at a typical
// hour of each part of the day. There is no date or hour to choose: it is a simulation, not a
// measurement, and the tour says so.
import * as THREE from "three";
import { TOUR_TIME } from "@realestate/shared";

export const TIMES = [
  { key: TOUR_TIME.MORNING, label: "Morning" },
  { key: TOUR_TIME.DAY, label: "Day" },
  { key: TOUR_TIME.EVENING, label: "Evening" },
  { key: TOUR_TIME.NIGHT, label: "Night" },
];

// "?time=evening" -> "evening"; anything unknown -> "day"
export function timeFromParam(value) {
  return TIMES.some((time) => time.key === value) ? value : TOUR_TIME.DAY;
}

// azimuth: degrees clockwise from north (90 = east). altitude: degrees above the horizon.
// sunDisc / moonDisc: how clearly each is seen in the sky. glow: the light around the sun.
// lamps: how bright the house lights are. lampShare: the share of them that is on (0.5 or 1).
// windows: how strongly the window glass glows from outside.
// skyShade: how much a lit file's own picture of the sky's light darkens its rooms. Low sun that
// comes far into a room also lights its ceiling, from the floor, so the morning has less of it.
// fixedTint: what a scan with its light painted in is multiplied by (it has no lights of its own).
// lampColor: the colour of lamps whose light is in the model's own pictures.
const LAMP_COLOR = { r: 1, g: 0.75, b: 0.47 };
const LOOKS = {
  [TOUR_TIME.MORNING]: {
    light: { azimuth: 98, altitude: 17, color: 0xffb765, intensity: 4.2 },
    sun: { azimuth: 98, altitude: 17 },
    ambient: { sky: 0xffe8c6, ground: 0xd6ae80, intensity: 1.02 },
    environment: 0.42,
    skyShade: 0.62,
    exposure: 1.06,
    sky: { top: 0x6ea9dc, middle: 0xb5d6ee, horizon: 0xfbe3bf, ground: 0xdcdacf },
    glow: { color: 0xffd08a, strength: 0.55 },
    sunDisc: 1,
    moonDisc: 0,
    stars: 0,
    lamps: 0,
    lampColor: LAMP_COLOR,
    lampShare: 0.5,
    windows: 0,
    fixedTint: { r: 1.0, g: 0.9, b: 0.74 },
  },
  [TOUR_TIME.DAY]: {
    light: { azimuth: 172, altitude: 60, color: 0xfffaf0, intensity: 3.0 },
    sun: { azimuth: 172, altitude: 60 },
    ambient: { sky: 0xf6faff, ground: 0xb0ada2, intensity: 0.95 },
    environment: 0.42,
    skyShade: 1,
    exposure: 1.0,
    sky: { top: 0x3f86cf, middle: 0x86b9e6, horizon: 0xdcebf6, ground: 0xe2e6e2 },
    glow: { color: 0xffffff, strength: 0.25 },
    sunDisc: 1,
    moonDisc: 0,
    stars: 0,
    lamps: 0,
    lampColor: LAMP_COLOR,
    lampShare: 0.5,
    windows: 0,
    fixedTint: { r: 1, g: 1, b: 1 },
  },
  [TOUR_TIME.EVENING]: {
    light: { azimuth: 262, altitude: 13, color: 0xff9148, intensity: 3.4 },
    sun: { azimuth: 262, altitude: 13 },
    ambient: { sky: 0xd9b3c4, ground: 0xa07866, intensity: 0.8 },
    environment: 0.24,
    skyShade: 1,
    exposure: 1.0,
    sky: { top: 0x55659f, middle: 0xd98fa0, horizon: 0xffb067, ground: 0xb99a90 },
    glow: { color: 0xff9a4a, strength: 0.8 },
    sunDisc: 1,
    moonDisc: 0,
    stars: 0.12,
    lamps: 0.75,
    lampColor: LAMP_COLOR,
    lampShare: 0.5,
    windows: 0.35,
    fixedTint: { r: 0.88, g: 0.6, b: 0.46 },
  },
  [TOUR_TIME.NIGHT]: {
    light: { azimuth: 140, altitude: 42, color: 0x9dbcf5, intensity: 1.6 },
    sun: { azimuth: 300, altitude: -25 },
    ambient: { sky: 0x86a2e0, ground: 0x55648a, intensity: 1.0 },
    environment: 0.07,
    skyShade: 1,
    exposure: 1.0,
    sky: { top: 0x070f28, middle: 0x12204a, horizon: 0x2a3b68, ground: 0x141c30 },
    glow: { color: 0x000000, strength: 0 },
    sunDisc: 0,
    moonDisc: 1,
    stars: 1,
    lamps: 1,
    lampColor: LAMP_COLOR,
    lampShare: 1,
    windows: 0.9,
    fixedTint: { r: 0.16, g: 0.21, b: 0.36 },
  },
};
// Where the moon hangs on the night sky (the night's light comes from it)
export const MOON = LOOKS[TOUR_TIME.NIGHT].light;
// The sun climbs over the house on its way from east to west, it does not run along the horizon
const ARC_DEG = 40;
const ARC_FULL_TURN_DEG = 162;

// Colours become THREE.Colors, so that every look can be blended
function prepare(value, key) {
  if (key === "fixedTint" || key === "lampColor") return new THREE.Color(value.r, value.g, value.b);
  if (typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, prepare(v, k)]));
  }
  return ["color", "sky", "ground", "top", "middle", "horizon"].includes(key)
    ? new THREE.Color(value)
    : value;
}
const PREPARED = Object.fromEntries(
  Object.entries(LOOKS).map(([key, look]) => [
    key,
    { ...prepare(look), moonlit: look.sunDisc === 0 },
  ]),
);

export function copyLook(look) {
  return Object.fromEntries(
    Object.entries(look).map(([key, value]) => {
      if (value.isColor) return [key, value.clone()];
      return [key, typeof value === "object" ? copyLook(value) : value];
    }),
  );
}

export function lookAt(time) {
  return copyLook(PREPARED[time]);
}

// The usual look with some values of a model's own: { light: { color: "#ffe2bd" }, ambient: {...} }
export function lookWith(time, own) {
  const look = lookAt(time);
  const put = (target, values) => {
    for (const [key, value] of Object.entries(values ?? {})) {
      if (target[key]?.isColor) target[key].set(value);
      else if (typeof target[key] === "object") put(target[key], value);
      else if (typeof target[key] === typeof value) target[key] = value;
    }
  };
  put(look, own);
  return look;
}

function blend(a, b, k) {
  if (a.isColor) return a.clone().lerp(b, k);
  if (typeof a === "object") {
    return Object.fromEntries(Object.keys(a).map((key) => [key, blend(a[key], b[key], k)]));
  }
  return typeof a === "number" ? a + (b - a) * k : k < 0.5 ? a : b;
}

// From the sun to the moon (or back) the one light first goes out where it stood, then comes on
// at the other place: a sun racing across the sky would throw wild shadows.
export function blendLooks(from, to, k) {
  if (k <= 0) return copyLook(from);
  if (k >= 1) return copyLook(to);
  const look = blend(from, to, k);
  if (from.moonlit !== to.moonlit) {
    const half = k < 0.5 ? from : to;
    look.light = {
      ...half.light,
      color: half.light.color.clone(),
      intensity: half.light.intensity * Math.abs(1 - 2 * k),
    };
  } else {
    const turn = Math.abs(to.light.azimuth - from.light.azimuth) / ARC_FULL_TURN_DEG;
    const arc = ARC_DEG * turn ** 2 * Math.sin(Math.PI * k);
    look.light.altitude += arc;
    look.sun.altitude += arc;
  }
  return look;
}

// northOffset: degrees clockwise, seen from above, from the model's -Z axis to true north
export function directionTo(azimuth, altitude, northOffset = 0, target = new THREE.Vector3()) {
  const a = THREE.MathUtils.degToRad(azimuth + northOffset);
  const h = THREE.MathUtils.degToRad(altitude);
  return target.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
}
