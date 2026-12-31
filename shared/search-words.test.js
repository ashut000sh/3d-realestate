// What people type into the search box, and what they should find. Run: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  knownWords,
  readWords,
  scoreListing,
  scoreLoosely,
  suggestPlaces,
} from "./search-words.js";

const home = (id, title, address, district, type, bedrooms, price, description = "") => ({
  id,
  title,
  address,
  district,
  type,
  bedrooms,
  price,
  description,
});
const HOMES = [
  home(
    1,
    "3BHK house in Budhanilkantha",
    "Ward 6, Budhanilkantha, Kathmandu",
    "Kathmandu",
    "sale",
    3,
    32500000,
  ),
  home(
    2,
    "2BHK flat in Baluwatar",
    "Baluwatar, near Bhatbhateni, Kathmandu",
    "Kathmandu",
    "rent",
    2,
    35000,
    "Sunny flat close to a large house.",
  ),
  home(3, "Thamel studio for travellers", "Thamel, Kathmandu", "Kathmandu", "short_stay", 1, 3500),
  home(4, "Newari house in Patan", "Mangal Bazaar, Patan", "Lalitpur", "sale", 4, 27500000),
  home(5, "Office floor in Pulchowk", "Pulchowk, Lalitpur", "Lalitpur", "rent", null, 120000),
  home(6, "Lakeside room with Phewa view", "Lakeside-6, Pokhara", "Kaski", "short_stay", 1, 5000),
  home(7, "Cottage near Sarangkot", "Sarangkot", "Kaski", "rent", 2, 28000),
  home(8, "Farm house in Bharatpur", "Bharatpur", "Chitwan", "sale", 4, 18500000),
  home(9, "Land with small house in Thimi", "Thimi", "Bhaktapur", "sale", 2, 16000000),
];
const find = (text) => {
  const wish = readWords(text, knownWords(HOMES));
  return HOMES.map((listing) => ({ id: listing.id, score: scoreListing(listing, wish) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ id }) => id);
};

describe("what people type", () => {
  test("a district finds every home in it", () => {
    assert.deepEqual(find("Kathmandu").sort(), [1, 2, 3]);
    assert.deepEqual(find("chitwan"), [8]);
    assert.deepEqual(find("Pokhara"), [6, 7]); // the one that names it comes first
    assert.deepEqual(find("patan"), [4, 5]);
  });
  test("bedrooms, however they are written", () => {
    for (const text of ["2bhk", "2 BHK", "2 bed", "two bedrooms"]) {
      assert.equal(readWords(text).minBedrooms, 2, text);
    }
    assert.equal(find("2 bhk")[0], 2); // exactly two bedrooms before more
    assert.deepEqual(find("3 bedroom house"), [1, 4, 8]);
  });
  test("a kind of home, also by another name", () => {
    assert.deepEqual(find("apartment"), [2]);
    assert.deepEqual(find("flats"), [2]);
    assert.deepEqual(find("land"), [9]);
    assert.ok(!find("house").includes(2)); // a flat whose text mentions a house
  });
  test("whole sentences", () => {
    assert.deepEqual(find("house in lalitpur"), [4]);
    assert.deepEqual(find("I am looking for a flat for rent in Kathmandu"), [2]);
    assert.deepEqual(find("house for sale in bhaktapur"), [9]);
  });
  test("prices in crore, lakh and thousand", () => {
    assert.equal(readWords("under 1.5 crore").maxPrice, 15000000);
    assert.equal(readWords("50 lakh").maxPrice, 5000000);
    assert.equal(readWords("rent below Rs. 30,000").maxPrice, 30000);
    assert.deepEqual(find("house under 2 crore").sort(), [7, 8, 9]);
  });
  test("small typing mistakes", () => {
    assert.deepEqual(readWords("katmandu").corrected, [{ from: "katmandu", to: "kathmandu" }]);
    assert.deepEqual(find("lalitpr").sort(), [4, 5]);
    assert.deepEqual(find("baluwater"), [2]);
    assert.deepEqual(find("appartment"), [2]);
  });
  test("Nepali, in both kinds of letters", () => {
    assert.deepEqual(find("काठमाडौँ").sort(), [1, 2, 3]);
    assert.deepEqual(find("ललितपुरमा घर"), [4]); // "in" as an ending ...
    assert.deepEqual(find("ललितपुर मा घर"), [4]); // ... and as a word
    assert.equal(readWords("३ बेडरुम").minBedrooms, 3);
    assert.deepEqual(find("jagga bhaktapur"), [9]);
  });
  test("words without a meaning for us find everything", () => {
    assert.equal(find("homes in Nepal").length, HOMES.length);
  });
  test("nothing fits everything: what comes closest", () => {
    const wish = readWords("5 bedroom flat in baluwatar", knownWords(HOMES));
    assert.equal(HOMES.filter((listing) => scoreListing(listing, wish)).length, 0);
    assert.ok(scoreLoosely(HOMES[1], wish) > scoreLoosely(HOMES[0], wish));
    assert.equal(scoreLoosely(HOMES[7], readWords("zzzz")), 0);
    assert.equal(scoreLoosely(HOMES[7], readWords("2 bhk zzzz")), 0); // bedrooms alone are not close
  });
});

describe("suggestions while typing", () => {
  const labels = (text) => suggestPlaces(HOMES, text).map(({ kind, label }) => `${kind} ${label}`);
  test("districts, areas and homes that begin like this", () => {
    assert.deepEqual(labels("bal"), ["area Baluwatar", "home 2BHK flat in Baluwatar"]);
    assert.equal(labels("kath")[0], "district Kathmandu");
    assert.deepEqual(labels("pokhara").slice(0, 2), ["district Kaski", "area Pokhara"]);
    // The number beside a place is the number of homes the search for it finds
    assert.equal(suggestPlaces(HOMES, "pok")[0].total, find("pokhara").length);
  });
  test("a typing mistake in a word that is not finished", () => {
    assert.equal(labels("katm")[0], "district Kathmandu");
    assert.equal(labels("buda")[0], "area Budhanilkantha");
  });
  test("nothing typed: the districts with homes", () => {
    assert.equal(labels("").length, 5);
    assert.equal(suggestPlaces(HOMES, "")[0].total, 3);
  });
  test("nothing that we have", () => assert.deepEqual(labels("xyzxyz"), []));
});
