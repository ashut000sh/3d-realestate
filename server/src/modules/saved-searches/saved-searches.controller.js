// SAVED SEARCHES controllers: read the request, call the service, send the response.
import { SAVED_SEARCHES, hasSearchFilters, readSearchFilters } from "@realestate/shared";
import { httpError } from "../../middleware/errorHandler.js";
import * as service from "./saved-searches.service.js";

// GET /api/saved-searches   (logged in)
// out: 200 { items: SavedSearch[] }   newest first
export async function list(req, res) {
  res.json(await service.listSavedSearches(req.user.id));
}

// POST /api/saved-searches   (logged in)
// in:  { name, filters: { q?, type?, district?, minPrice?, maxPrice?, minArea?, verifiedSeller? }, alerts? = true }
// out: 201 { savedSearch: SavedSearch }   409 if the same filters are already saved
export async function create(req, res) {
  const body = req.body ?? {};
  const { filters, error } = readSearchFilters(body.filters ?? {});
  if (error) throw httpError(400, error);
  if (!hasSearchFilters(filters)) {
    throw httpError(400, "Choose at least one filter before saving a search");
  }
  const name = readName(body.name);
  const alerts = body.alerts === undefined ? true : readBoolean(body.alerts, "alerts");
  res.status(201).json(await service.createSavedSearch(req.user.id, { name, filters, alerts }));
}

// PATCH /api/saved-searches/:id   (logged in, own searches only)
// in:  { name?, alerts? }   (the filters themselves can't change: save a new search instead)
// out: 200 { savedSearch: SavedSearch }
export async function update(req, res) {
  const body = req.body ?? {};
  const changes = {};
  if (body.name !== undefined) changes.name = readName(body.name);
  if (body.alerts !== undefined) changes.alerts = readBoolean(body.alerts, "alerts");
  if (Object.keys(changes).length === 0) throw httpError(400, "Send name or alerts to change");
  res.json(await service.updateSavedSearch(req.user.id, readId(req.params.id), changes));
}

// DELETE /api/saved-searches/:id   (logged in, own searches only)
// out: 200 { id }
export async function remove(req, res) {
  res.json(await service.deleteSavedSearch(req.user.id, readId(req.params.id)));
}

function readName(value) {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name) throw httpError(400, "Give the search a name");
  if (name.length > SAVED_SEARCHES.NAME_MAX_LENGTH) {
    throw httpError(400, `The name can be at most ${SAVED_SEARCHES.NAME_MAX_LENGTH} characters`);
  }
  return name;
}

function readBoolean(value, name) {
  if (typeof value !== "boolean") throw httpError(400, `${name} must be true or false`);
  return value;
}

function readId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, "id must be a positive number");
  return id;
}
