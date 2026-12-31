// LISTINGS controllers: read the request, call the service, send the response.
// No SQL in here. Database work belongs in listings.service.js.
import {
  DISTRICTS,
  FLOORS,
  LIMITS,
  LISTING_SORT,
  LISTING_TYPE,
  readPropertyFacts,
  readSearchFilters,
} from "@realestate/shared";
import { readViewer } from "../../middleware/auth.js";
import { httpError } from "../../middleware/errorHandler.js";
import { getInterest } from "../stats/stats.service.js";
import * as listingsService from "./listings.service.js";
import { listingFileUrl, receiveImages, removeFiles } from "./listings.upload.js";

const LISTING_TYPES = Object.values(LISTING_TYPE);
const LISTING_SORTS = Object.values(LISTING_SORT);

// GET /api/listings   (public)
// in:  query: ?q, type, minPrice, maxPrice, district, minBedrooms, minArea (sq ft),
//             minRoadWidth (feet), waterSupply, facing, parking (PARKING_FILTER), verifiedSeller (true = verified sellers only), sort (LISTING_SORT), page
// out: 200 { items: ListingSummary[], page, total }, with nothing found also
//      closest: { items: ListingSummary[], related }
export async function list(req, res) {
  // The filters are read the same way for saved searches (shared/search-filters.js)
  const { filters, error } = readSearchFilters(req.query);
  if (error) throw httpError(400, error);
  const { page } = req.query;
  const sort = req.query.sort || LISTING_SORT.NEWEST;
  if (!LISTING_SORTS.includes(sort)) {
    throw httpError(400, `sort must be one of: ${LISTING_SORTS.join(", ")}`);
  }
  res.json(
    await listingsService.listListings({
      ...filters,
      sort,
      page: page === undefined || page === "" ? 1 : readId(page, "page"),
    }),
  );
}

// GET /api/listings/suggest   (public)
// in:  query: ?q=what is typed so far (may be empty: the districts)
// out: 200 { items: Suggestion[] }, at most 7
export async function suggest(req, res) {
  const { filters, error } = readSearchFilters({ q: req.query.q });
  if (error) throw httpError(400, error);
  res.json(await listingsService.suggest(filters.q ?? ""));
}

// GET /api/listings/:id/similar   (public, same visibility as GET /api/listings/:id)
// out: 200 { items: ListingSummary[] }, at most LIMITS.SIMILAR
export async function similar(req, res) {
  const id = readId(req.params.id, "id");
  await listingsService.getVisibleListing(id, await readViewer(req));
  res.json(await listingsService.similarListings(id));
}

// GET /api/listings/compare   (public)
// in:  query: ?ids=1,2,3 (max 3)
// out: 200 { items: Listing[] }
export async function compare(req, res) {
  const ids = readIds(req.query.ids);
  if (ids.length > LIMITS.MAX_COMPARE) {
    throw httpError(400, `You can compare at most ${LIMITS.MAX_COMPARE} listings`);
  }
  res.json(await listingsService.compareListings(ids));
}

// "7,3,12" -> [7, 3, 12]
function readIds(value) {
  const parts = (typeof value === "string" ? value : "").split(",").filter((p) => p.trim() !== "");
  if (parts.length === 0) throw httpError(400, "ids is required, for example ?ids=1,2,3");
  return [...new Set(parts.map((part) => readId(part.trim(), "ids")))];
}

// GET /api/listings/by-ids   (public): the homes a visitor looked at last
// in:  query: ?ids=7,3,12 (max LIMITS.RECENT_HOMES)
// out: 200 { items: ListingSummary[] } in this order, live homes only
export async function byIds(req, res) {
  const ids = readIds(req.query.ids);
  if (ids.length > LIMITS.RECENT_HOMES) {
    throw httpError(400, `At most ${LIMITS.RECENT_HOMES} homes at once`);
  }
  res.json(await listingsService.listingsByIds(ids));
}

// GET /api/listings/mine   (seller)
// in:  -
// out: 200 { items: MyListing[] }   every status, newest first (MyListing: docs/API.md)
export async function mine(req, res) {
  res.json(await listingsService.listMyListings(req.user.id));
}

// GET /api/listings/:id   (public)
// in:  -
// out: 200 { listing: Listing, interest: { views, saves, visits } }
//      interest: totals for everyone to see, null where the number is too small to show
// Drafts are only shown to their seller and admins (see getVisibleListing).
// The route is public, so the token is optional here: read it if there is one.
export async function one(req, res) {
  const viewer = await readViewer(req);
  const id = readId(req.params.id, "id");
  const { listing } = await listingsService.getVisibleListing(id, viewer);
  res.json({ listing, interest: await getInterest(id) });
}

// POST /api/listings   (seller)
// in:  { title, description, type, price, district, address, lat, lng, bedrooms, bathrooms, areaSqft, floors,
//        and the optional property facts (shared/property-facts.js) }
// out: 201 { listing: Listing }
export async function create(req, res) {
  const fields = readListingFields(req.body ?? {}, { isCreate: true });
  // seller comes from the token, never from the body
  const result = await listingsService.createListing(req.user.id, fields);
  res.status(201).json(result);
}

// PATCH /api/listings/:id   (owner seller)
// in:  any CREATE fields
// out: 200 { listing: Listing }
export async function update(req, res) {
  const id = readId(req.params.id, "id");
  const fields = readListingFields(req.body ?? {}, { isCreate: false });
  res.json(await listingsService.updateListing(id, req.user.id, fields));
}

// POST /api/listings/:id/images   (owner seller)
// in:  multipart/form-data: images (1 to 10 .jpg/.png files, max 5 MB each)
// out: 200 { images: string[] }   (all image URLs for the listing, first one is the cover)
// Three steps, in this order:
//   1. check the listing exists and belongs to this seller (before any file is saved)
//   2. multer saves the files to server/uploads/listings/<id>/
//   3. store their URLs in listing_images
export const uploadImages = [
  async function checkOwner(req, _res, next) {
    await listingsService.assertOwner(readId(req.params.id, "id"), req.user.id);
    next();
  },
  receiveImages,
  async function saveImages(req, res) {
    const listingId = readId(req.params.id, "id");
    const files = req.files ?? [];
    if (files.length === 0) throw httpError(400, 'Choose at least 1 photo (field name "images")');
    try {
      const result = await listingsService.addImages(
        listingId,
        files.map((file) => ({ url: listingFileUrl(listingId, file.filename) })),
      );
      res.json(result);
    } catch (err) {
      removeFiles(files); // don't leave files on disk that the database doesn't know about
      throw err;
    }
  },
];

// ---------- input checks ----------

// Checks the listing fields in the body. On create, title/type/price/district are required.
// On update, every field is optional but must be valid if sent.
// Returns only the fields that were sent, in API (camelCase) names.
function readListingFields(body, { isCreate }) {
  const fields = {};
  const has = (key) => body[key] !== undefined;

  if (isCreate || has("title")) {
    if (typeof body.title !== "string" || body.title.trim().length < 3) {
      throw httpError(400, "Title must be at least 3 characters");
    }
    fields.title = body.title.trim();
  }
  if (isCreate || has("type")) {
    if (!LISTING_TYPES.includes(body.type)) {
      throw httpError(400, `type must be one of: ${LISTING_TYPES.join(", ")}`);
    }
    fields.type = body.type;
  }
  if (isCreate || has("price")) {
    const price = Number(body.price);
    if (body.price === null || body.price === "" || !Number.isFinite(price) || price <= 0) {
      throw httpError(400, "Price must be a number above 0");
    }
    fields.price = price;
  }
  if (isCreate || has("district")) {
    if (!DISTRICTS.includes(body.district)) {
      throw httpError(400, `district must be one of: ${DISTRICTS.join(", ")}`);
    }
    fields.district = body.district;
  }

  for (const key of ["description", "address"]) {
    if (has(key)) {
      if (body[key] !== null && typeof body[key] !== "string") {
        throw httpError(400, `${key} must be text`);
      }
      fields[key] = body[key] === null ? null : body[key].trim();
    }
  }

  if (has("lat")) fields.lat = readNullableNumber(body.lat, "lat", -90, 90);
  if (has("lng")) fields.lng = readNullableNumber(body.lng, "lng", -180, 180);

  for (const key of ["bedrooms", "bathrooms", "areaSqft"]) {
    if (has(key)) {
      const value = body[key];
      if (value === null) {
        fields[key] = null;
      } else if (!Number.isInteger(Number(value)) || Number(value) < 0 || value === "") {
        throw httpError(400, `${key} must be a whole number, 0 or more`);
      } else {
        fields[key] = Number(value);
      }
    }
  }

  // Floors: optional on create (the database default is 1), never null
  if (has("floors")) {
    const value = Number(body.floors);
    if (
      !Number.isInteger(value) ||
      value < FLOORS.MIN ||
      value > FLOORS.MAX ||
      body.floors === ""
    ) {
      throw httpError(400, `floors must be a whole number from ${FLOORS.MIN} to ${FLOORS.MAX}`);
    }
    fields.floors = value;
  }

  // Which way the house stands in its 3D tour: whole degrees 0-359, null = not known
  if (has("northOffsetDegrees")) {
    const value = body.northOffsetDegrees;
    if (value !== null && !(Number.isInteger(value) && value >= 0 && value <= 359)) {
      throw httpError(400, "northOffsetDegrees must be a whole number from 0 to 359, or null");
    }
    fields.northOffsetDegrees = value;
  }

  // Property facts: all optional, checked by the same code as the form in the browser
  const { facts, errors } = readPropertyFacts(body);
  const [wrong] = Object.keys(errors);
  if (wrong) throw httpError(400, `${wrong}: ${errors[wrong]}`);
  Object.assign(fields, facts);

  if (!isCreate && Object.keys(fields).length === 0) {
    throw httpError(400, "Send at least one field to change");
  }
  return fields;
}

// "7" -> 7. Anything that isn't a positive whole number -> 400.
function readId(value, name) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, `${name} must be a positive number`);
  return id;
}

// Body number that may be null (to clear it), within min..max.
function readNullableNumber(value, name, min, max) {
  if (value === null) return null;
  const number = Number(value);
  if (value === "" || !Number.isFinite(number) || number < min || number > max) {
    throw httpError(400, `${name} must be a number between ${min} and ${max}`);
  }
  return number;
}
