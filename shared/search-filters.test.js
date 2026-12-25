// Unit tests for shared/search-filters.js. Run: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { hasSearchFilters, readSearchFilters, searchFiltersToQuery } from "./search-filters.js";

test("empty values are left out, numbers and booleans are read from text", () => {
  assert.deepEqual(
    readSearchFilters({
      q: "  lakeside ",
      type: "rent",
      district: "",
      minPrice: "10000",
      maxPrice: undefined,
      minBedrooms: "3",
      minArea: null,
      verifiedSeller: "true",
      page: "3",
    }),
    {
      filters: {
        q: "lakeside",
        type: "rent",
        minPrice: 10000,
        minBedrooms: 3,
        verifiedSeller: true,
      },
    },
  );
  assert.deepEqual(readSearchFilters({ q: "   ", verifiedSeller: "false" }), { filters: {} });
  assert.deepEqual(readSearchFilters(), { filters: {} });
});

test("JSON bodies with real numbers and booleans read the same as query strings", () => {
  assert.deepEqual(
    readSearchFilters({ minPrice: 5, maxPrice: 50, minArea: 0, verifiedSeller: true }),
    { filters: { minPrice: 5, maxPrice: 50, minArea: 0, verifiedSeller: true } },
  );
});

test("property facts filters", () => {
  assert.deepEqual(
    readSearchFilters({
      minRoadWidth: "13",
      waterSupply: "boring",
      facing: "south_east",
      parking: "car",
    }),
    {
      filters: { minRoadWidth: 13, waterSupply: "boring", facing: "south_east", parking: "car" },
    },
  );
  assert.match(readSearchFilters({ waterSupply: "rain" }).error, /^waterSupply must be one of/);
  assert.match(readSearchFilters({ facing: "up" }).error, /^facing must be one of/);
  assert.match(readSearchFilters({ parking: "boat" }).error, /^parking must be one of/);
  assert.equal(readSearchFilters({ minRoadWidth: "x" }).error, "minRoadWidth must be a number");
});

test("bad values give a message", () => {
  assert.match(readSearchFilters({ type: "castle" }).error, /^type must be one of/);
  assert.match(readSearchFilters({ district: "Mars" }).error, /^district must be one of/);
  assert.equal(readSearchFilters({ minPrice: "abc" }).error, "minPrice must be a number");
  assert.equal(readSearchFilters({ minArea: -1 }).error, "minArea must be a number");
  assert.equal(readSearchFilters({ maxPrice: true }).error, "maxPrice must be a number");
  assert.equal(readSearchFilters({ minBedrooms: "many" }).error, "minBedrooms must be a number");
  assert.equal(readSearchFilters({ minBedrooms: 2.5 }).error, "minBedrooms must be a whole number");
  assert.equal(readSearchFilters({ q: 5 }).error, "q must be text");
  assert.match(readSearchFilters({ q: "x".repeat(101) }).error, /at most 100/);
  assert.equal(
    readSearchFilters({ minPrice: 10, maxPrice: 5 }).error,
    "minPrice cannot be more than maxPrice",
  );
  assert.equal(
    readSearchFilters({ verifiedSeller: "yes" }).error,
    "verifiedSeller must be true or false",
  );
});

test("the same search always gives the same query text, in a fixed order", () => {
  const a = searchFiltersToQuery({ district: "Kaski", type: "sale", q: "lake view" });
  const b = searchFiltersToQuery({ q: "lake view", type: "sale", district: "Kaski" });
  assert.equal(a, "q=lake+view&type=sale&district=Kaski");
  assert.equal(a, b);
  assert.equal(searchFiltersToQuery({}), "");
  assert.equal(searchFiltersToQuery({ q: "", minPrice: 0 }), "minPrice=0");
});

test("hasSearchFilters", () => {
  assert.equal(hasSearchFilters({}), false);
  assert.equal(hasSearchFilters({ q: "", type: "" }), false);
  assert.equal(hasSearchFilters({ minPrice: 0 }), true);
});
