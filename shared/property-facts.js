// Property facts: land area, road, water supply, facing, year built, parking, furnishing and amenities
// of a listing.
// The one place that checks them, for the form in the browser and for the API, plus the units
// people in Nepal use: feet and metres, Bikram Sambat (BS) and AD years.
//
//   readPropertyFacts({ roadWidthFt: "13", facing: "" })
//     -> { facts: { roadWidthFt: 13, facing: null }, errors: {} }   (only the keys that were sent)
//   readPropertyFacts({ yearBuiltBs: 3000 })
//     -> { facts: {}, errors: { yearBuiltBs: "Enter a year from 1700 to 2083 BS" } }
//   formatRoadWidth(13) -> "13 ft (4 m)"      formatYearBuilt(2075) -> "2075 BS (2018/19 AD)"
import {
  AMENITIES,
  FACING,
  FURNISHING,
  PROPERTY_FACTS,
  ROAD_TYPE,
  WATER_SUPPLY,
} from "./constants.js";

const METRES_PER_FOOT = 0.3048;
const oneDecimal = (number) => Math.round(number * 10) / 10;

export const feetToMetres = (feet) => oneDecimal(feet * METRES_PER_FOOT);

export const formatRoadWidth = (feet) => `${feet} ft (${feetToMetres(feet)} m)`;

// The BS year starts in the middle of April (13 to 15, it moves), so a BS year covers parts of
// two AD years: 2075 BS ran from April 2018 to April 2019.
export function bsYearToAd(bsYear) {
  const start = bsYear - 57;
  const end = start + 1;
  const sameCentury = Math.floor(start / 100) === Math.floor(end / 100);
  return `${start}/${sameCentury ? String(end % 100).padStart(2, "0") : end}`;
}

export const formatYearBuilt = (bsYear) => `${bsYear} BS (${bsYearToAd(bsYear)} AD)`;

export function currentBsYear(date = new Date()) {
  const newYear = new Date(date.getFullYear(), 3, 14); // 14 April
  return date.getFullYear() + (date >= newYear ? 57 : 56);
}

// ---------- reading what someone sent ----------

const isEmpty = (value) => value === null || value === "";
// "13" and 13 are numbers; true, [] and "a lot" are not
const toNumber = (value) =>
  typeof value === "number" || typeof value === "string" ? Number(value) : NaN;

function readNumber(value, { min, max, whole, message }) {
  const number = toNumber(value);
  const ok =
    Number.isFinite(number) &&
    number >= min &&
    number <= max &&
    (!whole || Number.isInteger(number));
  return ok ? { value: whole ? number : oneDecimal(number) } : { error: message };
}

function readChoice(value, choices, message) {
  return Object.values(choices).includes(value) ? { value } : { error: message };
}

// Several of a list: the kinds of water supply, the amenities
const readSeveral = (all) => (value) => {
  if (!Array.isArray(value) || !value.every((item) => all.includes(item))) {
    return { error: `Choose from: ${all.join(", ")}` };
  }
  // Always in the same order and each once; nothing ticked means "not provided"
  const chosen = all.filter((item) => value.includes(item));
  return { value: chosen.length > 0 ? chosen : null };
};

const readParking = (value) =>
  readNumber(value, {
    min: 0,
    max: PROPERTY_FACTS.PARKING_MAX,
    whole: true,
    message: `Enter a whole number from 0 to ${PROPERTY_FACTS.PARKING_MAX}`,
  });

const READ = {
  landAreaSqft: (value) =>
    readNumber(value, {
      min: PROPERTY_FACTS.LAND_AREA_MIN_SQFT,
      max: PROPERTY_FACTS.LAND_AREA_MAX_SQFT,
      whole: true,
      message: `Enter a whole number of at least ${PROPERTY_FACTS.LAND_AREA_MIN_SQFT} sq ft`,
    }),
  roadWidthFt: (value) =>
    readNumber(value, {
      min: PROPERTY_FACTS.ROAD_WIDTH_MIN_FT,
      max: PROPERTY_FACTS.ROAD_WIDTH_MAX_FT,
      message: `Enter a width from ${PROPERTY_FACTS.ROAD_WIDTH_MIN_FT} to ${PROPERTY_FACTS.ROAD_WIDTH_MAX_FT} feet`,
    }),
  roadType: (value) =>
    readChoice(value, ROAD_TYPE, `Choose from: ${Object.values(ROAD_TYPE).join(", ")}`),
  waterSupply: readSeveral(Object.values(WATER_SUPPLY)),
  facing: (value) => readChoice(value, FACING, `Choose from: ${Object.values(FACING).join(", ")}`),
  yearBuiltBs: (value, today) => {
    const latest = currentBsYear(today);
    return readNumber(value, {
      min: PROPERTY_FACTS.YEAR_BUILT_MIN_BS,
      max: latest,
      whole: true,
      message: `Enter a year from ${PROPERTY_FACTS.YEAR_BUILT_MIN_BS} to ${latest} BS`,
    });
  },
  carParking: readParking,
  bikeParking: readParking,
  furnishing: (value) =>
    readChoice(value, FURNISHING, `Choose from: ${Object.values(FURNISHING).join(", ")}`),
  amenities: readSeveral(AMENITIES),
};

// Also the order in which the website lists them
export const PROPERTY_FACT_KEYS = Object.keys(READ);

// body: anything with these keys, from the form (texts) or a JSON body. Other keys are ignored.
// null, "" and [] clear a fact. Keys that were not sent are left out of the answer.
export function readPropertyFacts(body = {}, today = new Date()) {
  const facts = {};
  const errors = {};
  for (const key of PROPERTY_FACT_KEYS) {
    if (body[key] === undefined) continue;
    const { value, error } = isEmpty(body[key]) ? { value: null } : READ[key](body[key], today);
    if (error) errors[key] = error;
    else facts[key] = value;
  }
  return { facts, errors };
}
