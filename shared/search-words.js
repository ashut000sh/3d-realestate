// What people type into the search box: "3 bedroom house in lalitpur", "2 bhk baluwatar", "katmandu",
// "flat under 50 lakh", "काठमाडौं". Plain functions without a database, used by GET /api/listings, by the
// suggestions while typing and by saved searches, so that all three understand the same.
//
//   const wish = readWords("2 bhk flat in katmandu", knownWords(listings));
//     -> { type: null, minBedrooms: 2, maxPrice: null, words: ["flat", "kathmandu"],
//          corrected: [{ from: "katmandu", to: "kathmandu" }] }
//   scoreListing(listing, wish)    0 = does not match, else the better the higher
//   scoreLoosely(listing, wish)    for when nothing matches everything: how close it comes
//   suggestPlaces(listings, "bal") districts, areas and homes that begin like this
//   listing: { id, title, address, district, description, type, bedrooms, price }
import { DISTRICTS, LISTING_TYPE } from "./constants.js";

// Nepali words, also in Latin letters -> the English word the listings use
const NEPALI = {
  काठमाडौं: "kathmandu",
  काठमाण्डौ: "kathmandu",
  काठमान्डौ: "kathmandu",
  काठमाण्डौं: "kathmandu",
  काठमांडू: "kathmandu",
  ललितपुर: "lalitpur",
  पाटन: "patan",
  भक्तपुर: "bhaktapur",
  पोखरा: "pokhara",
  कास्की: "kaski",
  चितवन: "chitwan",
  भरतपुर: "bharatpur",
  ठमेल: "thamel",
  बालुवाटार: "baluwatar",
  बूढानीलकण्ठ: "budhanilkantha",
  बुढानिलकण्ठ: "budhanilkantha",
  कीर्तिपुर: "kirtipur",
  थिमि: "thimi",
  झम्सिखेल: "jhamsikhel",
  लेकसाइड: "lakeside",
  घर: "house",
  फ्ल्याट: "flat",
  फ्लाट: "flat",
  अपार्टमेन्ट: "apartment",
  कोठा: "room",
  जग्गा: "land",
  कार्यालय: "office",
  अफिस: "office",
  बेडरुम: "bedroom",
  बेडरूम: "bedroom",
  भाडा: "rent",
  भाडामा: "rent",
  बिक्री: "sale",
  बिक्रीमा: "sale",
  करोड: "crore",
  लाख: "lakh",
  हजार: "thousand",
  मा: "in",
  को: "of",
  ghar: "house",
  jagga: "land",
  kotha: "room",
  bhada: "rent",
  bhadama: "rent",
  bikri: "sale",
  bikrima: "sale",
  ktm: "kathmandu",
};
// Places that stand for a whole district, although the address may not name them
const DISTRICT_OF = {
  pokhara: "Kaski",
  patan: "Lalitpur",
  bharatpur: "Chitwan",
  sauraha: "Chitwan",
};
// Words for the same kind of home. "land" is no island: words match from their beginning
const KINDS = [
  ["house", "bungalow", "villa", "cottage"],
  ["flat", "apartment"],
  ["room", "studio"],
  ["land", "plot"],
  ["office"],
];
const OFFERS = {
  rent: LISTING_TYPE.RENT,
  rental: LISTING_TYPE.RENT,
  lease: LISTING_TYPE.RENT,
  sale: LISTING_TYPE.SALE,
  sell: LISTING_TYPE.SALE,
  buy: LISTING_TYPE.SALE,
  stay: LISTING_TYPE.SHORT_STAY,
  holiday: LISTING_TYPE.SHORT_STAY,
};
const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const BEDROOM = /^(bhk|br|beds?|bedrooms?)$/;
const UNITS = { crore: 1e7, cr: 1e7, lakh: 1e5, lac: 1e5, thousand: 1e3, k: 1e3 };
const PRICE =
  /(?:\b(?:under|below|up ?to|max|maximum|within|less than)\s*)?(?:\b(?:rs|npr)\b\.?\s*)?(\d+(?:[.,]\d+)*)\s*(crore|cr|lakh|lac|thousand|k)s?\b/g;
const PRICE_IN_FULL =
  /\b(?:under|below|up ?to|max|maximum|within|less than)\s*(?:(?:rs|npr)\b\.?\s*)?(\d[\d,]{3,})/g;
// Words that say nothing about which home
const EMPTY_WORDS = new Set(
  (
    "a an and any around at best for from good home homes i in is looking me my near need nepal new of on or " +
    "properties property real estate rs npr show the to want ward with under below up"
  ).split(" "),
);
const FIELDS = [
  ["title", 6],
  ["address", 5],
  ["district", 5],
  ["description", 1],
];

// "ललितपुरमा" is "ललितपुर" with the ending for "in"
const ENDING = /(मा|को|का|की|बाट|हरू|हरु)$/;
function translate(word) {
  if (Object.hasOwn(NEPALI, word)) return NEPALI[word];
  const stem = word.replace(ENDING, "");
  return Object.hasOwn(NEPALI, stem) ? NEPALI[stem] : word;
}

const DIGITS = "०१२३४५६७८९";
const plain = (text) =>
  String(text ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[०-९]/g, (digit) => DIGITS.indexOf(digit))
    .replace(/ँ/g, "ं")
    .replace(/[\p{L}\p{M}]+/gu, translate);
const wordsOf = (text) => plain(text).match(/[\p{L}\p{M}]+|\d+/gu) ?? [];

// Every word in these listings, so that a typing mistake can be told from a word we don't have
export function knownWords(listings) {
  const words = [...DISTRICTS, ...Object.keys(DISTRICT_OF), ...KINDS.flat()].map((word) =>
    word.toLowerCase(),
  );
  for (const listing of listings) {
    for (const [field] of FIELDS) words.push(...wordsOf(listing[field]));
  }
  return new Set(words.filter((word) => word.length > 2 && !/\d/.test(word)));
}

// How many letters have to change, be added, taken out or swapped to get from a to b
function distance(a, b) {
  const rows = [Array.from({ length: b.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

// The word somebody probably meant, or null. People rarely get the first letter wrong.
function closest(word, known) {
  if (word.length < 4) return null;
  const limit = word.length < 6 ? 1 : 2;
  let best = null;
  for (const other of known) {
    if (other[0] !== word[0] || Math.abs(other.length - word.length) > limit) continue;
    const far = distance(word, other);
    if (far <= limit && (!best || far < best.far)) best = { word: other, far };
  }
  return best?.word ?? null;
}

export function readWords(text, known = knownWords([])) {
  const wish = { type: null, minBedrooms: null, maxPrice: null, words: [], corrected: [] };
  const rest = plain(text)
    .replace(PRICE, (_, amount, unit) => {
      wish.maxPrice = Math.round(Number(amount.replace(/,/g, "")) * UNITS[unit]);
      return " ";
    })
    .replace(PRICE_IN_FULL, (_, amount) => {
      wish.maxPrice = Number(amount.replace(/,/g, ""));
      return " ";
    });
  const all = rest.match(/[\p{L}\p{M}]+|\d+/gu) ?? [];

  for (let i = 0; i < all.length; i++) {
    const count = NUMBERS[all[i]] ?? (/^\d+$/.test(all[i]) ? Number(all[i]) : null);
    if (count !== null) {
      // "3 bhk", "three bedrooms". Any other number says nothing we know
      if (BEDROOM.test(all[i + 1] ?? "") && count > 0) {
        wish.minBedrooms = count;
        i++;
      }
      continue;
    }
    let word = all[i];
    if (word.length < 3 || EMPTY_WORDS.has(word) || BEDROOM.test(word)) continue;
    if (Object.hasOwn(OFFERS, word)) {
      wish.type = OFFERS[word];
      continue;
    }
    const begins = (start) => known.has(start) || [...known].some((w) => w.startsWith(start));
    if (!begins(word)) {
      const one = word.replace(/s$/, ""); // "houses"
      const meant = begins(one) && one.length > 2 ? one : closest(word, known);
      if (meant && meant !== one) wish.corrected.push({ from: word, to: meant });
      word = meant ?? word;
    }
    if (!wish.words.includes(word)) wish.words.push(word);
  }
  return wish;
}

const begins = (parts, word) =>
  parts.some((part) => (word.length < 3 ? part === word : part.startsWith(word)));

// How well one word fits: best in the title, then in the address, least in the description
function wordScore(word, listing, parts) {
  const group = KINDS.find((kind) => kind.includes(word));
  if (group) {
    // What the title calls itself counts: a flat is no house because its text mentions one
    const named = KINDS.some((kind) => kind.some((name) => begins(parts.title, name)));
    const where = named ? parts.title : parts.description;
    if (begins(where, word)) return named ? 6 : 1;
    return group.some((name) => begins(where, name)) ? (named ? 3 : 1) : 0;
  }
  const found = FIELDS.find(([field]) => begins(parts[field], word));
  if (found) return found[1];
  return DISTRICT_OF[word] === listing.district ? 2 : 0;
}

const partsOf = (listing) =>
  Object.fromEntries(FIELDS.map(([field]) => [field, wordsOf(listing[field])]));

export function scoreListing(listing, wish) {
  if (wish.type && listing.type !== wish.type) return 0;
  if (wish.minBedrooms && !(listing.bedrooms >= wish.minBedrooms)) return 0;
  if (wish.maxPrice && !(Number(listing.price) <= wish.maxPrice)) return 0;
  let score = wish.minBedrooms && listing.bedrooms === wish.minBedrooms ? 5 : 1;
  const parts = partsOf(listing);
  for (const word of wish.words) {
    const points = wordScore(word, listing, parts);
    if (points === 0) return 0;
    score += points;
  }
  return score;
}

export function scoreLoosely(listing, wish) {
  if (wish.type && listing.type !== wish.type) return 0;
  const parts = partsOf(listing);
  let score = wish.words.reduce((sum, word) => sum + wordScore(word, listing, parts), 0);
  // Two bedrooms alone are not close to "2 bhk flat in Baluwatar"
  if (wish.words.length > 0 && score === 0) return 0;
  if (wish.minBedrooms && listing.bedrooms >= wish.minBedrooms) score += 2;
  if (wish.maxPrice && Number(listing.price) <= wish.maxPrice) score += 2;
  return score;
}

// "Ward 6, Budhanilkantha, Kathmandu" -> ["Budhanilkantha"]
const areasOf = ({ address, district }) =>
  (address ?? "")
    .split(",")
    .map((part) => part.trim().replace(/[-\s]\d+$/, ""))
    .filter((part) => part && !/^(ward|near)\b/i.test(part) && part !== district);

// While somebody types: up to seven places and homes. Nothing typed yet: the districts.
//   { kind: "district", label, total } | { kind: "area", label, district, total }
//   | { kind: "home", label, district, id }
export function suggestPlaces(listings, text) {
  const found = findPlaces(listings, text, begins);
  return found.length ? found : findPlaces(listings, text, beginsLike);
}

// "katm" for Kathmandu: one letter is wrong, and the word is not finished yet
const beginsLike = (parts, word) =>
  word.length > 3 &&
  parts.some((part) => part[0] === word[0] && distance(word, part.slice(0, word.length)) < 2);

function findPlaces(listings, text, matches) {
  const known = knownWords(listings);
  const { words } = readWords(text, known);
  const typed = plain(text).trim() !== "";
  if (typed && words.length === 0) return [];
  const fits = (label, more = "") => {
    const parts = wordsOf(`${label} ${more}`);
    return words.every((word) => matches(parts, word));
  };
  const districts = DISTRICTS.map((label) => ({
    kind: "district",
    label,
    total: listings.filter((listing) => listing.district === label).length,
  })).filter(
    ({ label, total }) =>
      total > 0 && (fits(label) || words.some((word) => DISTRICT_OF[word] === label)),
  );
  if (!typed) return districts;

  // As many homes as the search for this area finds
  const totalOf = (label) =>
    listings.filter((listing) => scoreListing(listing, readWords(label, known)) > 0).length;
  const areas = new Map();
  for (const listing of listings) {
    for (const label of areasOf(listing)) {
      const area = { kind: "area", label, district: listing.district };
      if (fits(label)) areas.set(label.toLowerCase(), area);
    }
  }
  const homes = listings
    .filter((listing) => fits(listing.title))
    .map(({ id, title, district }) => ({ kind: "home", label: title, district, id }));
  return [
    ...districts.slice(0, 2),
    ...[...areas.values()].slice(0, 3).map((area) => ({ ...area, total: totalOf(area.label) })),
    ...homes,
  ].slice(0, 7);
}
