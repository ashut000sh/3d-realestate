// The price tags on both maps of the results, and which homes share one.
// A tag has a point in the colour of the type (as on the cards) and is dark when the home has a 3D tour.
// data-active on the tag's wrapper (group/tag) colours it, see TAG.
import { TYPE_COLOR } from "../../components/ListingCard.jsx";

export const TAG =
  "inline-flex origin-bottom items-center gap-1.5 rounded-full py-1.5 pr-3 pl-2.5 text-xs font-semibold whitespace-nowrap shadow-lift ring-1 transition-[background-color,color,scale] group-data-active/tag:scale-120 group-data-active/tag:bg-brass group-data-active/tag:text-void";
const WITH_TOUR = "bg-void text-white ring-white/25";
const NO_TOUR = "bg-surface text-ink ring-ink/15";
export const TOGETHER = "bg-primary pl-3 text-on-ink ring-white/25";
export const tagColors = (listing) => (listing.hasTour ? WITH_TOUR : NO_TOUR);
export const typePoint = (type) => `h-2 w-2 rounded-full ring-1 ring-white/70 ${TYPE_COLOR[type]}`;

export const NEPAL = { lat: 28.1, lng: 84.1 }; // its middle, used when there are no results
export const CLOSEST_ZOOM = 17;

// The room one tag needs on the map, in pixels
const TAG_ROOM = { x: 100, y: 36 };

// Puts homes together whose tags would lie on top of each other.
// placeOf(listing): where it lies on the screen, { x, y } in pixels
// -> [{ homes: [listing, ...], at: { x, y } }, ...]
export function groupByPlace(listings, placeOf, room = TAG_ROOM) {
  const groups = listings.map((listing) => ({ homes: [listing], at: placeOf(listing) }));
  const covers = (a, b) => Math.abs(a.at.x - b.at.x) < room.x && Math.abs(a.at.y - b.at.y) < room.y;
  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
      const [a, b] = [groups[i], groups[j]];
      if (!covers(a, b)) continue;
      const all = a.homes.length + b.homes.length;
      const middle = (axis) => (a.at[axis] * a.homes.length + b.at[axis] * b.homes.length) / all;
      groups[i] = { homes: [...a.homes, ...b.homes], at: { x: middle("x"), y: middle("y") } };
      groups.splice(j, 1);
      i = -1; // the shared tag stands elsewhere: look at all of them again
      break;
    }
  }
  return groups;
}
