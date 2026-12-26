// The property facts of a listing in words, for the Listing and Compare pages.
//   propertyFacts(listing) -> [{ key: "roadWidthFt", icon: "road", label: "Road width", value: "13 ft (4 m)" }, ...]
//   overviewFacts(listing) -> the same and the size and the rooms, shorter and for a grid: a value can
//     have a note under it, { ..., label: "Year built", value: "2079 BS", note: "2022/23 AD" }
// Always all of them, in the same order. value is null when the seller has not said.
import {
  FACING_LABEL,
  FURNISHING_LABEL,
  ROAD_TYPE_LABEL,
  WATER_SUPPLY_LABEL,
  bsYearToAd,
  formatLocalArea,
  formatLocalAreaShort,
  formatRoadWidth,
  formatSqft,
  formatYearBuilt,
  sqftToM2,
} from "@realestate/shared";

export const NOT_PROVIDED = "Not provided";

// ["municipal", "well"] -> "Municipal or Melamchi, well"
function waterInWords(kinds) {
  const [first, ...rest] = kinds.map((kind) => WATER_SUPPLY_LABEL[kind]);
  return [first, ...rest.map((label) => label.toLowerCase())].join(", ");
}

const parkingInWords = (one, many) => (count) =>
  count === 0 ? "None" : `${count} ${count === 1 ? one : many}`;

const landInWords = (sqft, { district }) =>
  `${formatLocalAreaShort(sqft, district)} (${formatSqft(sqft)})`;

const FACTS = [
  { key: "landAreaSqft", icon: "plot", label: "Land area", words: landInWords },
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
  {
    key: "furnishing",
    icon: "armchair",
    label: "Furnishing",
    words: (state) => FURNISHING_LABEL[state],
  },
];

const isKnown = (value) => value !== null && value !== undefined;

export const propertyFacts = (listing) =>
  FACTS.map(({ key, icon, label, words }) => ({
    key,
    icon,
    label,
    value: isKnown(listing[key]) ? words(listing[key], listing) : null,
  }));

// 2 and 0 -> "2 cars"; 0 and 0 -> "None"; not said and 3 -> "3 bikes"
function parkingTogether({ carParking, bikeParking }) {
  if (!isKnown(carParking) && !isKnown(bikeParking)) return null;
  const spaces = [
    carParking > 0 && parkingInWords("car", "cars")(carParking),
    bikeParking > 0 && parkingInWords("bike", "bikes")(bikeParking),
  ].filter(Boolean);
  return spaces.length > 0 ? spaces.join(", ") : "None";
}

const count = (value) => (isKnown(value) ? String(value || "None") : null);

export function overviewFacts(listing) {
  const { district, landAreaSqft, areaSqft, roadWidthFt, roadType, yearBuiltBs } = listing;
  const fact = (key, icon, label, value, note) => ({ key, icon, label, value, note });
  const roadKind = roadType ? ROAD_TYPE_LABEL[roadType] : null;
  return [
    fact(
      "land",
      "plot",
      "Land area",
      landAreaSqft > 0 ? formatLocalAreaShort(landAreaSqft, district) : null,
      landAreaSqft > 0 && formatSqft(landAreaSqft),
    ),
    fact(
      "built",
      "area",
      "Built-up area",
      areaSqft > 0 ? formatSqft(areaSqft) : null,
      areaSqft > 0 &&
        `${formatLocalArea(areaSqft, district)}, ${Math.round(sqftToM2(areaSqft))}\u00a0m²`,
    ),
    fact("floors", "floors", "Floors", count(listing.floors)),
    fact("bedrooms", "bed", "Bedrooms", count(listing.bedrooms)),
    fact("bathrooms", "bath", "Bathrooms", count(listing.bathrooms)),
    fact("furnishing", "armchair", "Furnishing", FURNISHING_LABEL[listing.furnishing] ?? null),
    fact(
      "road",
      "road",
      "Road access",
      isKnown(roadWidthFt) ? formatRoadWidth(roadWidthFt) : roadKind,
      isKnown(roadWidthFt) && roadKind,
    ),
    fact("facing", "compass", "Facing", FACING_LABEL[listing.facing] ?? null),
    fact(
      "year",
      "calendar",
      "Year built",
      isKnown(yearBuiltBs) ? `${yearBuiltBs} BS` : null,
      isKnown(yearBuiltBs) && `${bsYearToAd(yearBuiltBs)} AD`,
    ),
    fact("parking", "car", "Parking", parkingTogether(listing)),
    fact(
      "water",
      "water",
      "Water supply",
      listing.waterSupply?.length ? waterInWords(listing.waterSupply) : null,
    ),
  ];
}
