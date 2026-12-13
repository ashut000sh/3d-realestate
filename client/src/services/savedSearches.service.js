import { API, buildPath } from "@realestate/shared";
import { request } from "./api.js";

export const getSavedSearches = () => request("GET", API.SAVED_SEARCHES.LIST).then((d) => d.items);
// filters: as on the Search page; empty ones are fine (the server leaves them out)
export const createSavedSearch = ({ name, filters, alerts }) =>
  request("POST", API.SAVED_SEARCHES.CREATE, { body: { name, filters, alerts } }).then(
    (d) => d.savedSearch,
  );
// changes: { name?, alerts? }
export const updateSavedSearch = (id, changes) =>
  request("PATCH", buildPath(API.SAVED_SEARCHES.UPDATE, { id }), { body: changes }).then(
    (d) => d.savedSearch,
  );
export const deleteSavedSearch = (id) =>
  request("DELETE", buildPath(API.SAVED_SEARCHES.REMOVE, { id }));
