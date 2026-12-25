// Unit tests for shared/property-facts.js. Run: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bsYearToAd,
  currentBsYear,
  formatRoadWidth,
  formatYearBuilt,
  readPropertyFacts,
} from "./property-facts.js";

const TODAY = new Date(2026, 11, 23); // 2083 BS

test("feet are shown with metres", () => {
  assert.equal(formatRoadWidth(13), "13 ft (4 m)");
  assert.equal(formatRoadWidth(20), "20 ft (6.1 m)");
  assert.equal(formatRoadWidth(8.5), "8.5 ft (2.6 m)");
});

test("a BS year is shown with the two AD years it covers", () => {
  assert.equal(formatYearBuilt(2075), "2075 BS (2018/19 AD)");
  assert.equal(bsYearToAd(2065), "2008/09");
  assert.equal(bsYearToAd(2056), "1999/2000");
});

test("the BS year changes in the middle of April", () => {
  assert.equal(currentBsYear(new Date(2026, 3, 1)), 2082);
  assert.equal(currentBsYear(new Date(2026, 3, 20)), 2083);
  assert.equal(currentBsYear(TODAY), 2083);
});

test("texts from a form are read, only the facts that were sent come back", () => {
  assert.deepEqual(
    readPropertyFacts(
      { title: "House", roadWidthFt: "13.25", yearBuiltBs: "2075", carParking: "0", facing: "" },
      TODAY,
    ),
    { facts: { roadWidthFt: 13.3, facing: null, yearBuiltBs: 2075, carParking: 0 }, errors: {} },
  );
  assert.deepEqual(readPropertyFacts(), { facts: {}, errors: {} });
});

test("water supply: several, each once, in a fixed order; none means not provided", () => {
  const read = (waterSupply) => readPropertyFacts({ waterSupply }).facts.waterSupply;
  assert.deepEqual(read(["tanker", "municipal", "tanker"]), ["municipal", "tanker"]);
  assert.equal(read([]), null);
  assert.equal(read(null), null);
});

test("land area, furnishing and amenities are read like the other facts", () => {
  assert.deepEqual(
    readPropertyFacts({
      landAreaSqft: "1711",
      furnishing: "semi_furnished",
      amenities: ["garden", "kitchen", "garden"],
    }),
    {
      facts: {
        landAreaSqft: 1711,
        furnishing: "semi_furnished",
        amenities: ["kitchen", "garden"],
      },
      errors: {},
    },
  );
  assert.deepEqual(readPropertyFacts({ landAreaSqft: "", furnishing: "", amenities: [] }).facts, {
    landAreaSqft: null,
    furnishing: null,
    amenities: null,
  });
  const { facts, errors } = readPropertyFacts({
    landAreaSqft: 12.5,
    furnishing: "nice",
    amenities: ["helipad"],
  });
  assert.deepEqual(facts, {});
  assert.equal(errors.landAreaSqft, "Enter a whole number of at least 50 sq ft");
  assert.match(errors.furnishing, /^Choose from: unfurnished/);
  assert.match(errors.amenities, /^Choose from: living_room/);
});

test("every wrong fact gets its own message", () => {
  const { facts, errors } = readPropertyFacts(
    {
      roadWidthFt: "wide",
      roadType: "motorway",
      waterSupply: ["rain"],
      facing: "up",
      yearBuiltBs: 2084,
      carParking: 1.5,
      bikeParking: 2,
    },
    TODAY,
  );
  assert.deepEqual(facts, { bikeParking: 2 });
  assert.equal(errors.roadWidthFt, "Enter a width from 1 to 200 feet");
  assert.equal(errors.yearBuiltBs, "Enter a year from 1700 to 2083 BS");
  assert.equal(errors.carParking, "Enter a whole number from 0 to 50");
  assert.match(errors.roadType, /^Choose from: blacktopped/);
  assert.match(errors.waterSupply, /^Choose from: municipal/);
  assert.match(errors.facing, /^Choose from: north/);
});
