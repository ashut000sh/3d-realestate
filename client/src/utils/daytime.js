// The four times of day of the house on the home page, and which one it is in Nepal right now.
// The pictures: client/public/home/cover-<time>-wide-1440/2560.webp and -tall-720/1440.webp, all from the
// same two cameras, so they can fade into each other. Made with nepali-house/scripts/cover2k.sh and photo_web.mjs.
export const DAYTIMES = [
  { name: "morning", label: "Morning", from: 5 },
  { name: "day", label: "Day", from: 10 },
  { name: "evening", label: "Evening", from: 16 },
  { name: "night", label: "Night", from: 19 },
];

const CLOCK = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kathmandu",
  hour: "2-digit",
  minute: "2-digit",
});

// -> { clock: "17:05", name: "evening" }
export function nowInNepal(date = new Date()) {
  const clock = CLOCK.format(date);
  const hour = Number(clock.slice(0, 2));
  const now = DAYTIMES.findLast((time) => hour >= time.from) ?? DAYTIMES.at(-1);
  return { clock, name: now.name };
}

// The same house in the middle of the picture, for the first screen of the home page and the
// welcome page (components/HouseCover.jsx)
export const coverPicture = (name, shape) => {
  const [small, large] = shape === "wide" ? [1440, 2560] : [720, 1440];
  const file = (width) => `/home/cover-${name}-${shape}-${width}.webp`;
  return { src: file(small), srcSet: `${file(small)} ${small}w, ${file(large)} ${large}w` };
};
