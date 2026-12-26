// The details of a property as a form: "List your property" and "Edit details" share it.
// Everything is text while someone is typing (the water supply and the amenities are lists of what is ticked). These
// functions check it and turn it into what the API expects (docs/API.md -> LISTINGS.CREATE and UPDATE). The boxes: components/PropertyFields.jsx
import { DISTRICTS, LISTING_TYPE, PROPERTY_FACT_KEYS, readPropertyFacts } from "@realestate/shared";

export const EMPTY_PROPERTY = {
  title: "",
  type: LISTING_TYPE.SALE,
  price: "",
  district: DISTRICTS[0],
  address: "",
  bedrooms: "",
  bathrooms: "",
  areaSqft: "",
  floors: "1",
  description: "",
  // Property facts, all optional
  roadWidthFt: "",
  roadType: "",
  waterSupply: [],
  facing: "",
  yearBuiltBs: "",
  carParking: "",
  bikeParking: "",
  landAreaSqft: "",
  furnishing: "",
  amenities: [],
};

const COUNTS = ["bedrooms", "bathrooms", "areaSqft"];
const NUMBERS = [
  "price",
  "floors",
  ...COUNTS,
  "roadWidthFt",
  "yearBuiltBs",
  "carParking",
  "bikeParking",
  "landAreaSqft",
];

// What is in a box -> what the API gets. An empty box, or nothing ticked, is null.
function toValue(key, entry) {
  if (Array.isArray(entry)) return entry.length > 0 ? entry : null;
  const text = entry.trim();
  if (!text) return null;
  return NUMBERS.includes(key) ? Number(text) : text;
}

// The list after one of its items is ticked or unticked, always in the order of `all`
export const toggleItem = (all, chosen, one, on) =>
  all.filter((item) => (item === one ? on : chosen.includes(item)));

// A listing from the API -> the texts in the form
export function propertyToForm(listing) {
  return Object.fromEntries(
    Object.entries(EMPTY_PROPERTY).map(([key, empty]) => {
      const value = listing[key] ?? empty;
      return [key, Array.isArray(value) ? value : String(value)];
    }),
  );
}

// { title: "what is wrong", ... }, empty when everything is fine
export function checkProperty(form) {
  const errors = {};
  if (form.title.trim().length < 3) errors.title = "Enter a title of at least 3 characters";
  if (!(Number(form.price) > 0)) errors.price = "Enter a price above 0";
  for (const key of COUNTS) {
    const count = Number(form[key]); // an empty box counts as 0
    if (!Number.isInteger(count) || count < 0) errors[key] = "Enter a whole number";
  }
  const facts = Object.fromEntries(PROPERTY_FACT_KEYS.map((key) => [key, form[key]]));
  return { ...errors, ...readPropertyFacts(facts).errors };
}

// For a new listing: what was filled in
export function filledIn(form) {
  const fields = {};
  for (const [key, entry] of Object.entries(form)) {
    const value = toValue(key, entry);
    if (value !== null) fields[key] = value;
  }
  return fields;
}

// For an existing listing: what is different from `before`. An emptied box is cleared (null).
export function changedFields(form, before) {
  const fields = {};
  for (const [key, entry] of Object.entries(form)) {
    const value = toValue(key, entry);
    if (String(value) !== String(toValue(key, before[key]))) fields[key] = value;
  }
  return fields;
}
