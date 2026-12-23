// The details of a property as a form: "List your property" and "Edit details" share it.
// Everything is text while someone is typing. These functions check it and turn it into what the
// API expects (docs/API.md -> LISTINGS.CREATE and UPDATE). The boxes: components/PropertyFields.jsx
import { DISTRICTS, LISTING_TYPE } from "@realestate/shared";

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
};

const COUNTS = ["bedrooms", "bathrooms", "areaSqft"];
const NUMBERS = ["price", "floors", ...COUNTS];
const toValue = (key, text) => (NUMBERS.includes(key) ? Number(text) : text);

// A listing from the API -> the texts in the form
export function propertyToForm(listing) {
  return Object.fromEntries(
    Object.entries(EMPTY_PROPERTY).map(([key, empty]) => [key, String(listing[key] ?? empty)]),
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
  return errors;
}

// For a new listing: what was filled in
export function filledIn(form) {
  const fields = {};
  for (const [key, text] of Object.entries(form)) {
    if (text.trim()) fields[key] = toValue(key, text.trim());
  }
  return fields;
}

// For an existing listing: what is different from `before`. An emptied box is cleared (null).
export function changedFields(form, before) {
  const fields = {};
  for (const [key, text] of Object.entries(form)) {
    if (text.trim() === before[key].trim()) continue;
    fields[key] = text.trim() ? toValue(key, text.trim()) : null;
  }
  return fields;
}
