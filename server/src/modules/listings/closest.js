// When a search finds nothing: which homes come closest to it, best first.
//   closestHomes(rows, filters, wish) -> { rows, related }
//   rows: live homes with CLOSEST_COLUMNS; filters: readSearchFilters(); wish: readWords()
//   related: false when no home has anything in common with the search (then they are only "other homes")
import { DISTRICTS, scoreLoosely } from "@realestate/shared";

export const CLOSEST_COLUMNS =
  "l.id, l.title, l.address, l.district, l.description, l.type, l.bedrooms, l.price, l.area_sqft, l.road_width_ft";

// The main town of each district [lat, lng]: Bhaktapur is closer to Lalitpur than to Kaski
const TOWN = {
  Kathmandu: [27.717, 85.324],
  Lalitpur: [27.659, 85.325],
  Bhaktapur: [27.671, 85.43],
  Kaski: [28.21, 83.986],
  Chitwan: [27.683, 84.433],
};
const NEAR_KM = 40; // a home further away than this is not "close" any more

function kilometres([lat1, lng1], [lat2, lng2]) {
  const north = (lat1 - lat2) * 111;
  const east = (lng1 - lng2) * 111 * Math.cos((lat1 * Math.PI) / 180);
  return Math.hypot(north, east);
}
const nearness = (a, b) => {
  if (a === b) return 1;
  if (!TOWN[a] || !TOWN[b]) return 0;
  return Math.max(0, 0.8 * (1 - kilometres(TOWN[a], TOWN[b]) / NEAR_KM));
};

// 1 when a home has at least what was asked for, less the further it is away from it
const atLeast = (have, want) => (have ? Math.min(1, have / want) : 0);
const atMost = (have, want) => (have ? Math.min(1, want / have) : 0);

function score(home, filters, wish) {
  let points = 0;
  const type = filters.type ?? wish.type;
  if (type) points += home.type === type ? 3 : 0;

  const named = DISTRICTS.find((name) => wish.words.includes(name.toLowerCase()));
  const district = filters.district ?? named;
  if (district) points += 3 * nearness(home.district, district);
  // The other words: a house for a house. The district is counted already.
  const words = wish.words.filter((word) => word !== named?.toLowerCase());
  if (words.length && scoreLoosely(home, { ...wish, type: null, words }) > 0) points += 2;

  // Prices are for the whole home, a month or a night, so they only compare within one type
  if (!type || home.type === type) {
    const price = Number(home.price);
    const { maxPrice = wish.maxPrice, minPrice } = filters;
    if (maxPrice) points += 2 * atMost(price, maxPrice);
    if (minPrice) points += 2 * atLeast(price, minPrice);
  }
  const bedrooms = filters.minBedrooms ?? wish.minBedrooms;
  if (bedrooms) points += 2 * atLeast(home.bedrooms, bedrooms);
  if (filters.minArea) points += atLeast(home.area_sqft, filters.minArea);
  if (filters.minRoadWidth) points += atLeast(home.road_width_ft, filters.minRoadWidth);
  return points;
}

export function closestHomes(homes, filters, wish) {
  const scored = homes.map((home) => ({ home, points: score(home, filters, wish) }));
  const best = Math.max(0, ...scored.map(({ points }) => points));
  scored.sort((a, b) => b.points - a.points); // equal ones keep their order: newest first
  return { rows: scored.map(({ home }) => home), related: best >= 0.5 };
}
