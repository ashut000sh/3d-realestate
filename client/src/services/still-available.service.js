// Frontend side of the STILL AVAILABLE module. Shapes: docs/API.md -> STILL AVAILABLE.
// answer: one of AVAILABILITY_ANSWER. Answers give { listingId, status, lastConfirmedAt }.
import { API, buildPath } from "@realestate/shared";
import { request } from "./api.js";

export const answerAvailability = (id, answer) =>
  request("PATCH", buildPath(API.STILL_AVAILABLE.ANSWER, { id }), { body: { answer } });

// With the token of a reminder email, no login needed. Checking changes nothing.
export const checkAvailabilityLink = (token) =>
  request("POST", API.STILL_AVAILABLE.LINK_CHECK, { body: { token } }).then((d) => d.listing);
export const answerAvailabilityLink = (token, answer) =>
  request("POST", API.STILL_AVAILABLE.LINK_ANSWER, { body: { token, answer } });
