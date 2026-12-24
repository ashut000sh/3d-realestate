// Search filters in words, for the Search page, the "Save search" pop-up and the Saved page.
//   describeSearch({ type: "rent", district: "Kaski", maxPrice: 30000, verifiedSeller: true })
//     -> { title: "Homes for rent in Kaski", details: ["Up to Rs. 30K", "Verified sellers"] }
//   activeFilters(same)
//     -> [{ label: "For rent", clear: { type: "" } }, { label: "Kaski", clear: { district: "" } }, ...]
import { LISTING_TYPE, SAVED_SEARCHES } from "@realestate/shared";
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
  if (filters.verifiedSeller === true || filters.verifiedSeller === "true") {
    entries.push({ label: "Verified sellers", clear: { verifiedSeller: "" } });
  }
  return entries;
}

export function describeSearch(filters = {}) {
  let title = TYPE_WORDS[filters.type] ?? "Homes";
  if (has(filters.district)) title += ` in ${filters.district}`;
  if (has(filters.q)) title += ` matching "${filters.q}"`;
  return { title, details: detailFilters(filters).map((entry) => entry.label) };
}

// clear: what to change to take this filter away
export function activeFilters(filters = {}) {
  return [
    has(filters.q) && { label: `"${filters.q}"`, clear: { q: "" } },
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
