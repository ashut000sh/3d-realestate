// Saved search filters in words, for the "Save search" pop-up and the Saved page.
//   describeSearch({ type: "rent", district: "Kaski", maxPrice: 30000, verifiedSeller: true })
//     -> { title: "Homes for rent in Kaski", details: ["Up to Rs 30K", "Verified sellers"] }
import { LISTING_TYPE, SAVED_SEARCHES } from "@realestate/shared";
import { formatCompactPrice } from "./formatPrice.js";

const TYPE_WORDS = {
  [LISTING_TYPE.SALE]: "Homes for sale",
  [LISTING_TYPE.RENT]: "Homes for rent",
  [LISTING_TYPE.SHORT_STAY]: "Short stays",
};

const has = (value) => value !== undefined && value !== null && value !== "";

export function describeSearch(filters = {}) {
  let title = TYPE_WORDS[filters.type] ?? "Homes";
  if (has(filters.district)) title += ` in ${filters.district}`;
  if (has(filters.q)) title += ` matching "${filters.q}"`;

  const details = [];
  const min = has(filters.minPrice) ? formatCompactPrice(filters.minPrice) : null;
  const max = has(filters.maxPrice) ? formatCompactPrice(filters.maxPrice) : null;
  if (min && max) details.push(`${min} to ${max}`);
  else if (min) details.push(`From ${min}`);
  else if (max) details.push(`Up to ${max}`);
  if (has(filters.minArea)) {
    details.push(`${Number(filters.minArea).toLocaleString("en-IN")}+ sq ft`);
  }
  if (filters.verifiedSeller === true || filters.verifiedSeller === "true") {
    details.push("Verified sellers");
  }
  return { title, details };
}

// A starting name for a new saved search (the user can change it)
export function suggestSearchName(filters) {
  const { title, details } = describeSearch(filters);
  // "Up to Rs 40K" -> "up to Rs 40K" (only the first letter: keep "Rs" and "K" as they are)
  const first = details[0];
  const name = first ? `${title}, ${first[0].toLowerCase()}${first.slice(1)}` : title;
  return name.length <= SAVED_SEARCHES.NAME_MAX_LENGTH
    ? name
    : `${name.slice(0, SAVED_SEARCHES.NAME_MAX_LENGTH - 1).trimEnd()}…`;
}
