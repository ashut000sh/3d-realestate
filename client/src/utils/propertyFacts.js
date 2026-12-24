// The property facts of a listing in words, for the Listing and Compare pages.
//   propertyFacts(listing) -> [{ key: "roadWidthFt", icon: "road", label: "Road width", value: "13 ft (4 m)" }, ...]
// Always all of them, in the same order. value is null when the seller has not said.
import {
  FACING_LABEL,
  ROAD_TYPE_LABEL,
  WATER_SUPPLY_LABEL,
  formatRoadWidth,
  formatYearBuilt,
} from "@realestate/shared";

export const NOT_PROVIDED = "Not provided";

// ["municipal", "well"] -> "Municipal or Melamchi, well"
function waterInWords(kinds) {
  const [first, ...rest] = kinds.map((kind) => WATER_SUPPLY_LABEL[kind]);
  return [first, ...rest.map((label) => label.toLowerCase())].join(", ");
}

const parkingInWords = (one, many) => (count) =>
  count === 0 ? "None" : `${count} ${count === 1 ? one : many}`;

const FACTS = [
  { key: "roadWidthFt", icon: "road", label: "Road width", words: formatRoadWidth },
  { key: "roadType", icon: "layers", label: "Road type", words: (type) => ROAD_TYPE_LABEL[type] },
  { key: "waterSupply", icon: "water", label: "Water supply", words: waterInWords },
  { key: "facing", icon: "compass", label: "Facing", words: (side) => FACING_LABEL[side] },
  { key: "yearBuiltBs", icon: "calendar", label: "Year built", words: formatYearBuilt },
  { key: "carParking", icon: "car", label: "Car parking", words: parkingInWords("car", "cars") },
  {
    key: "bikeParking",
    icon: "bike",
    label: "Bike parking",
    words: parkingInWords("bike", "bikes"),
  },
];

export const propertyFacts = (listing) =>
  FACTS.map(({ key, icon, label, words }) => ({
    key,
    icon,
    label,
    value: listing[key] === null || listing[key] === undefined ? null : words(listing[key]),
  }));
