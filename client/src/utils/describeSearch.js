// Search filters in words, for the Search page, the "Save search" pop-up and the Saved page.
//   describeSearch({ type: "rent", district: "Kaski", maxPrice: 30000, verifiedSeller: true })
//     -> { title: "Homes for rent in Kaski", details: ["Up to Rs. 30K", "Verified sellers"] }
//   activeFilters(same)
//     -> [{ label: "For rent", clear: { type: "" } }, { label: "Kaski", clear: { district: "" } }, ...]
import {
  FACING_LABEL,
  LISTING_TYPE,
  PARKING_FILTER,
  SAVED_SEARCHES,
  WATER_SUPPLY_LABEL,
  formatRoadWidth,
} from "@realestate/shared";
import { LISTING_TYPE_LABEL, formatCompactPrice } from "./formatPrice.js";

const TYPE_WORDS = {
  [LISTING_TYPE.SALE]: "Homes for sale",
  [LISTING_TYPE.RENT]: "Homes for rent",
  [LISTING_TYPE.SHORT_STAY]: "Short stays",
};

// The choices for "Bedrooms" on Home and Search
export const BEDROOM_OPTIONS = [1, 2, 3, 4, 5].map((count) => ({
  value: String(count),
  label: `${count} or more`,
}));

// The choices for "Highest price" (rent: for a month, short stay: for a night)
export const MAX_PRICES = {
  [LISTING_TYPE.SALE]: [1_00_00_000, 2_00_00_000, 3_00_00_000, 5_00_00_000, 10_00_00_000],
  [LISTING_TYPE.RENT]: [20_000, 35_000, 50_000, 1_00_000, 2_00_000],
  [LISTING_TYPE.SHORT_STAY]: [3_000, 5_000, 10_000, 20_000],
};

// The choices for "Road width" on Search: widths that are common in Nepal, in feet
export const ROAD_WIDTH_OPTIONS = [8, 10, 13, 16, 20, 26].map((feet) => ({
  value: String(feet),
  label: `${formatRoadWidth(feet)} or more`,
}));

export const PARKING_LABEL = {
  [PARKING_FILTER.CAR]: "Car parking",
  [PARKING_FILTER.BIKE]: "Bike parking",
  [PARKING_FILTER.BOTH]: "Car and bike parking",
};

const has = (value) => value !== undefined && value !== null && value !== "";

// Price, size and so on: one entry for each that is set
function detailFilters(filters) {
  const entries = [];
  const min = has(filters.minPrice) ? formatCompactPrice(filters.minPrice) : null;
  const max = has(filters.maxPrice) ? formatCompactPrice(filters.maxPrice) : null;
  if (min || max) {
    const label = min && max ? `${min} to ${max}` : min ? `From ${min}` : `Up to ${max}`;
    entries.push({ label, clear: { minPrice: "", maxPrice: "" } });
  }
  if (has(filters.minBedrooms) && Number(filters.minBedrooms) > 0) {
    const count = Number(filters.minBedrooms);
    entries.push({
      label: `${count} or more ${count === 1 ? "bedroom" : "bedrooms"}`,
      clear: { minBedrooms: "" },
    });
  }
  if (has(filters.minArea)) {
    entries.push({
      label: `From ${Number(filters.minArea).toLocaleString("en-IN")} sq ft`,
      clear: { minArea: "" },
    });
  }
  if (has(filters.minRoadWidth)) {
    entries.push({
      label: `Road ${formatRoadWidth(Number(filters.minRoadWidth))} or more`,
      clear: { minRoadWidth: "" },
    });
  }
  if (has(filters.waterSupply)) {
    const kind = WATER_SUPPLY_LABEL[filters.waterSupply] ?? filters.waterSupply;
    entries.push({ label: `Water: ${kind}`, clear: { waterSupply: "" } });
  }
  if (has(filters.facing)) {
    const side = FACING_LABEL[filters.facing] ?? filters.facing;
    entries.push({ label: `Facing ${side}`, clear: { facing: "" } });
  }
  if (has(filters.parking)) {
    entries.push({
      label: PARKING_LABEL[filters.parking] ?? filters.parking,
      clear: { parking: "" },
    });
  }
  if (filters.verifiedSeller === true || filters.verifiedSeller === "true") {
    entries.push({ label: "Verified sellers", clear: { verifiedSeller: "" } });
  }
  return entries;
}

export function describeSearch(filters = {}) {
  let title = TYPE_WORDS[filters.type] ?? "Homes";
  if (has(filters.district)) title += ` in ${filters.district}`;
  if (has(filters.q)) title += ` matching “${filters.q}”`;
  return { title, details: detailFilters(filters).map((entry) => entry.label) };
}

// clear: what to change to take this filter away
export function activeFilters(filters = {}) {
  return [
    has(filters.q) && { label: `“${filters.q}”`, clear: { q: "" } },
    has(filters.type) && {
      label: LISTING_TYPE_LABEL[filters.type] ?? filters.type,
      clear: { type: "" },
    },
    has(filters.district) && { label: filters.district, clear: { district: "" } },
    ...detailFilters(filters),
  ].filter(Boolean);
}

// A starting name for a new saved search (the user can change it)
export function suggestSearchName(filters) {
  const { title, details } = describeSearch(filters);
  // "Up to Rs. 40K" -> "up to Rs. 40K" (only the first letter: keep "Rs." and "K" as they are)
  const first = details[0];
  const name = first ? `${title}, ${first[0].toLowerCase()}${first.slice(1)}` : title;
  return name.length <= SAVED_SEARCHES.NAME_MAX_LENGTH
    ? name
    : `${name.slice(0, SAVED_SEARCHES.NAME_MAX_LENGTH - 1).trimEnd()}…`;
}
