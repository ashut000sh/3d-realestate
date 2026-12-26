// The site's one icon set: simple lines on a 24x24 grid, all with the same line width.
// <Icon name="search" className="h-5 w-5" />   Sizes: h-4 w-4 in small text, h-5 w-5, h-6 w-6.
// Icons are decoration (hidden from screen readers): the button or text beside them says it in words.
const PATHS = {
  search: "M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm10 2-4.35-4.35",
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z",
  cube: "M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 0v20M3 7l9 5 9-5",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  bed: "M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 14h18M3 18v2m18-2v2M7 9V6h4v3",
  bath: "M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3Zm2 0V5a2 2 0 0 1 4 0M7 20l-1 2m12-2 1 2",
  area: "M4 4h6M4 4v6M20 4h-6M20 4v6M4 20h6M4 20v-6M20 20h-6M20 20v-6",
  calendar: "M4 6h16v15H4V6Zm0 4h16M8 3v4m8-4v4",
  chat: "M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.4A8 8 0 1 1 21 12Z",
  heart: "M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9Z",
  compare: "M4 5h6.5v14H4zM13.5 5H20v14h-6.5zM4 11h6.5M13.5 11H20",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  pencil: "M4 20h4L19.5 8.5l-4-4L4 16v4Zm8.5-12.5 4 4",
  check: "m5 12 5 5 9-11",
  x: "M6 6l12 12M18 6 6 18",
  arrowRight: "M5 12h14m-6-6 6 6-6 6",
  arrowLeft: "M19 12H5m6-6-6 6 6 6",
  chevronLeft: "m15 6-6 6 6 6",
  chevronRight: "m9 6 6 6-6 6",
  chevronDown: "m6 9 6 6 6-6",
  menu: "M4 7h16M4 12h16M4 17h16",
  flag: "M5 21V4m0 0h11l-2 4 2 4H5",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2Zm4 4a2 2 0 0 0 4 0",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
  logout: "M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z",
  shieldCheck: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Zm-3.5 9 2.5 2.5 4.5-5",
  mailCheck: "M4 6h16v7M4 6v12h9M4 6l8 7 8-7m-5 12 2 2 4-4",
  mail: "M4 6h16v12H4V6Zm0 0 8 7 8-7",
  lock: "M6 11h12v10H6V11Zm2 0V8a4 4 0 0 1 8 0v3",
  phone:
    "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  eyeOff:
    "M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.3 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2",
  camera: "M4 8h3l2-3h6l2 3h3v12H4V8Zm8 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  download: "M12 4v12m-5-5 5 5 5-5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3",
  upload: "M12 16V4m-5 5 5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3",
  ruler: "M3 17 17 3l4 4L7 21l-4-4Zm4-4 2 2m1-5 2 2m1-5 2 2",
  rotate: "M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5",
  expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  send: "m4 12 16-8-6 16-2.5-6.5L4 12Z",
  spark:
    "M12 2.5c.8 5.700 3.800 8.700 9.500 9.500-5.700.8-8.700 3.800-9.500 9.500-.8-5.700-3.800-8.700-9.500-9.500 5.700-.8 8.700-3.800 9.500-9.500Z", // filled: fill-current stroke-none
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z",
  star: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z",
  key: "M15 8a4 4 0 1 1-3.5 6L4 21l-1-1 1-3h3v-3h3l1.5-1.5A4 4 0 0 1 15 8Zm1 0h.01",
  layers: "m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5",
  // Two storeys pulled apart (the tour's "Floors" button)
  building:
    "M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M9 7.5h1.5m3 0H15M9 11.5h1.5m3 0H15M10 21v-5h4v5",
  floors: "M3 17.5 12 22l9-4.5L12 13l-9 4.5ZM3 6.5 12 11l9-4.5L12 2 3 6.5Zm9 7.5v-2",
  chart: "M4 20V10m6 10V4m6 16v-7m4 7H2",
  users:
    "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10a7 7 0 0 1 14 0m1-10a3 3 0 1 0 0-6m5 16a6 6 0 0 0-4-5.6",
  clock: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Zm0-13v4l3 2",
  info: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Zm0-10v6m0-9h.01",
  alert: "M12 3 2 20h20L12 3Zm0 6v5m0 3h.01",
  image: "M4 5h16v14H4V5Zm0 11 5-5 4 4 2-2 5 5M15 9h.01",
  trash: "M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3",
  filter: "M4 5h16l-6 8v6l-4-2v-4L4 5Z",
  map: "m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14",
  grid: "M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z",
  scan: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16",
  play: "M7 4v16l13-8L7 4Z",
  pause: "M9 5v14M15 5v14",
  pano: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.4 2.5 3.5 5.5 3.5 9s-1.1 6.5-3.5 9c-2.4-2.5-3.5-5.5-3.5-9s1.1-6.5 3.5-9Z",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 3v2m0 14v2m9-9h-2M5 12H3m15.4-6.4L17 7M7 17l-1.4 1.4m12.8 0L17 17M7 7 5.6 5.6",
  sunrise:
    "M4 18h16M7 14a5 5 0 0 1 10 0M12 3v4m-7 1 1.8 1.8M19 8l-1.8 1.8M9.5 5.5 12 3l2.5 2.5M8 21.5h8",
  sunset:
    "M4 18h16M7 14a5 5 0 0 1 10 0M12 7V3m-7 5 1.8 1.8M19 8l-1.8 1.8M9.5 4.5 12 7l2.5-2.5M8 21.5h8",
  moon: "M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z",
  external: "M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  // Property facts
  road: "M8 4 4 20M16 4l4 16M12 4v3m0 3.5v3m0 3.5v3",
  water: "M12 3s6.5 6.8 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 9.8 12 3 12 3Z",
  compass: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Zm3.8-12.8-2.3 5.3-5.3 2.3 2.3-5.3 5.3-2.3Z",
  car: "M5 11l1.7-4.3A1 1 0 0 1 7.6 6h8.8a1 1 0 0 1 .9.7L19 11M4 11h16a1 1 0 0 1 1 1v5H3v-5a1 1 0 0 1 1-1Zm1 6v2m14-2v2M7 14h.01M17 14h.01",
  bike: "M5.5 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm13 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM5.5 16H11l4-5.5H8L5.5 16M14 6h2.5l2 10",
  // Nearby places
  school: "M2 9l10-5 10 5-10 5L2 9Zm4 2v5c2 2 10 2 12 0v-5M22 9v6",
  health: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z",
  pill: "M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7l7-7ZM7 10l7 7",
  bus: "M5 4h14v13H5V4Zm0 8h14M8 17v3m8-3v3M8 14.5h.01M16 14.5h.01",
  temple: "M12 2v3m-5 5 5-5 5 5M5 10h14M6 10v10m12-10v10M3 21h18M10 21v-5h4v5",
  cart: "M3 4h2l2.4 11h11.2L21 7H6.2M9 20h.01M18 20h.01",
  bank: "M3 9 12 4l9 5M4 10h16M6 10v8m4-8v8m4-8v8m4-8v8M3 20h18",
  walk: "M13 4h.01M10 21l2-6 3 3v3m-6-9 3-3 3 3 3 1M9 12l-2 4",
  share:
    "M8.6 13.5 15.4 17.5M15.4 6.5 8.6 10.5M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  copy: "M9 9h11v11H9V9ZM5 15H4V4h11v1",
  // A home's facts and amenities (utils/propertyFacts.js, utils/amenities.js)
  plot: "M7 6h10l4 12H3L7 6Zm-2 6h14M12 6v12",
  armchair:
    "M7 11V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v4M7 15h10v-2a2 2 0 1 1 3 1.7V18H4v-3.3A2 2 0 1 1 7 13v2Zm-1 3v2m12-2v2",
  sofa: "M5 11V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M12 5v10M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3v-5Zm2 5v2m14-2v2",
  pot: "M5 11h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-6ZM3 11h18M2.5 14.5H5m14 0h2.5M9 8V6m3 2V4m3 4V6",
  cutlery: "M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2.3 1.3-3.5 4-3.5 7.5V14H17",
  lamp: "M4 14h16a8 5 0 0 1-16 0ZM12 19v2m-4 0h8M12 11c-2-1.5-2-4 0-7 2 3 2 5.5 0 7Z",
  book: "M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2Zm0 0v14",
  washer: "M5 3h14v18H5V3Zm0 5h14M8 5.5h.01M11 5.5h.01M12 18.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  box: "M3 4h18v4H3V4Zm1.5 4v12h15V8M10 12h4",
  balcony: "M3 13h18M4 21h16M5 13v8m4.7-8v8m4.6-8v8M19 13v8M7 13V8a5 5 0 0 1 10 0v5M12 3v10",
  parasol: "M12 3v18M3 11a9 8 0 0 1 18 0H3Zm5 10h8",
  sprout: "M12 21v-9c0-4 3-7 8-7 0 4.5-3 7-8 7m0 4c0-3-2.5-5.5-7.5-5.5C4.5 14 7 16 12 16",
  garage: "M3 21V9l9-5 9 5v12M7 21v-9h10v9M7 15h10M7 18h10",
  pool: "M3 16.5c1.5 1.2 3 1.2 4.5 0s3-1.2 4.5 0 3 1.2 4.5 0 3-1.2 4.5 0M3 20.5c1.5 1.2 3 1.2 4.5 0s3-1.2 4.5 0 3 1.2 4.5 0 3-1.2 4.5 0M8.5 13V5.5a2 2 0 0 1 4 0M16 13V5.5a2 2 0 0 1 4 0M8.5 9H16",
  lift: "M5 3h14v18H5V3Zm4.5 7L12 7l2.5 3m-5 4 2.5 3 2.5-3",
  airCon: "M3 5h18v8H3V5Zm3 5h12M8 16c0 2-1.2 2.2-1.2 4M12 16v4m4-4c0 2 1.2 2.2 1.2 4",
  flame:
    "M12 3c.5 3.5 5.5 6 5.5 11.5a5.5 5.5 0 0 1-11 0c0-2 .8-3.4 2-4.7.3 1.4 1 2.2 2 2.5C10 9 10.5 6 12 3Z",
  tank: "M6 8v11a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V8M4.5 8h15M7 8c0-1.8 2-3 5-3s5 1.2 5 3M12 5V3M6 13.5c2 1.3 4 1.3 6 0s4-1.3 6 0",
  wifi: "M3 9.5a13 13 0 0 1 18 0M6 13a8.5 8.5 0 0 1 12 0m-9 3.3a4.3 4.3 0 0 1 6 0M12 19.5h.01",
  cctv: "M4 5.5 17.5 9 16 14.5 2.5 11 4 5.5Zm13 5.3 4 1.7-4.7 1M7 12.3V17H3m0-2.5v5",
  battery: "M3 7h15v10H3V7Zm15 3h3v4h-3M11 9.5 8.5 12h4L10 14.5",
  solar: "M6 4h12l3 11H3L6 4ZM4.5 9.5h15M12 4v11m0 0v5m-4 0h8",
  rain: "M7 14a4 4 0 0 1 .5-8A5 5 0 0 1 17 7.5a3.3 3.3 0 0 1 0 6.5H7Zm1 3-1 3m5.5-3-1 3m5.5-3-1 3",
  bolt: "M13 2 5 13.5h6L10 22l9-12h-6.5L13 2Z",
  quake: "M3 10.5 12 3l9 7.5M5.5 8.5V14M18.5 8.5V14M3 18h4l2-3.5 3 6.5 3-6.5 2 3.5h4",
  tap: "M3 10h10a5 5 0 0 1 5 5v1h-4v-1a1 1 0 0 0-1-1H3v-4Zm6 0V6M6 6h6m4 13v2",
  pump: "M3 7h6.5m5 0H21M12 3v9.5M9.5 3h5M12 14.5s2.7 2.5 2.7 4.2a2.7 2.7 0 0 1-5.4 0c0-1.7 2.7-4.2 2.7-4.2Z",
};

// The raw path data, for places that need an icon outside React (map markers)
export const ICON_PATHS = PATHS;

export default function Icon({ name, className = "h-5 w-5", ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      {...props}
    >
      {/* The line stays 1.5px thick however large the icon is drawn */}
      <path d={PATHS[name] ?? PATHS.info} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
