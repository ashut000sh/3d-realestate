// Search filters: the one place that says what a home search is.
// Used by GET /api/listings (the Search page), saved searches on the server
// and the Search / Saved pages in the browser, so they all read filters the same way.
//
//   readSearchFilters({ type: "rent", minPrice: "10000", q: " " })
//     -> { filters: { type: "rent", minPrice: 10000 } }      (empty values are left out)
//   readSearchFilters({ minPrice: 5, maxPrice: 1 })
//     -> { error: "minPrice cannot be more than maxPrice" }
//   searchFiltersToQuery({ district: "Kaski", type: "sale" })  -> "type=sale&district=Kaski"
import {
  DISTRICTS,
  FACING,
  LISTING_TYPE,
  PARKING_FILTER,
  SAVED_SEARCHES,
  WATER_SUPPLY,
} from "./constants.js";

// Also the order they are written in a URL, so the same search always gives the same text
export const SEARCH_FILTER_KEYS = [
  "q",
  "type",
  "district",
  "minPrice",
  "maxPrice",
  "minBedrooms",
  "minArea",
  "minRoadWidth", // feet
  "waterSupply",
  "facing",
  "parking",
  "verifiedSeller",
];

// Filters with a fixed list of values
const CHOICES = {
  type: Object.values(LISTING_TYPE),
  district: DISTRICTS,
  waterSupply: Object.values(WATER_SUPPLY),
  facing: Object.values(FACING),
  parking: Object.values(PARKING_FILTER),
};
const isEmpty = (value) => value === undefined || value === null || value === "";

// raw: query-string values (strings) or a JSON body (numbers, booleans). Unknown keys are ignored.
// Returns { filters } with only the filters that are set, or { error } with a message for the user.
export function readSearchFilters(raw = {}) {
  const filters = {};

  if (!isEmpty(raw.q)) {
    if (typeof raw.q !== "string") return { error: "q must be text" };
    const q = raw.q.trim();
    if (q.length > SAVED_SEARCHES.QUERY_MAX_LENGTH) {
      return { error: `q can be at most ${SAVED_SEARCHES.QUERY_MAX_LENGTH} characters` };
    }
    if (q) filters.q = q;
  }

  for (const [key, choices] of Object.entries(CHOICES)) {
    if (isEmpty(raw[key])) continue;
    if (!choices.includes(raw[key])) {
      return { error: `${key} must be one of: ${choices.join(", ")}` };
    }
    filters[key] = raw[key];
  }

  for (const key of ["minPrice", "maxPrice", "minBedrooms", "minArea", "minRoadWidth"]) {
    if (isEmpty(raw[key])) continue;
    const number = Number(raw[key]);
    if (typeof raw[key] === "boolean" || !Number.isFinite(number) || number < 0) {
      return { error: `${key} must be a number` };
    }
    filters[key] = number;
  }
  if (
    filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    filters.minPrice > filters.maxPrice
  ) {
    return { error: "minPrice cannot be more than maxPrice" };
  }
  if (filters.minBedrooms !== undefined && !Number.isInteger(filters.minBedrooms)) {
    return { error: "minBedrooms must be a whole number" };
  }

  // Only "true" is kept: "false" means the same as not filtering
  if (!isEmpty(raw.verifiedSeller)) {
    if (![true, false, "true", "false"].includes(raw.verifiedSeller)) {
      return { error: "verifiedSeller must be true or false" };
    }
    if (raw.verifiedSeller === true || raw.verifiedSeller === "true") filters.verifiedSeller = true;
  }

  return { filters };
}

// Filters (as readSearchFilters returns them) -> "type=rent&district=Kaski" for a /search link.
// Same filters always give the same text, so it can also be used to compare two searches.
export function searchFiltersToQuery(filters = {}) {
  const params = new URLSearchParams();
  for (const key of SEARCH_FILTER_KEYS) {
    if (!isEmpty(filters[key])) params.set(key, String(filters[key]));
  }
  return params.toString();
}

export const hasSearchFilters = (filters = {}) =>
  SEARCH_FILTER_KEYS.some((key) => !isEmpty(filters[key]));
