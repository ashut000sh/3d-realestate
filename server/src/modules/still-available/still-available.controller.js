// STILL-AVAILABLE controllers: read the request, call the service, send the response.
import { AVAILABILITY_ANSWER } from "@realestate/shared";
import { httpError } from "../../middleware/errorHandler.js";
import * as service from "./still-available.service.js";

const ANSWERS = Object.values(AVAILABILITY_ANSWER);

// PATCH /api/listings/:id/still-available   (owner seller)
// in:  { answer: "available" | "closed" | "paused" }
// out: 200 { listingId, status, lastConfirmedAt }   409 if an admin hid it or it is not live yet
export async function answer(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, "id must be a positive number");
  res.json(await service.answerAsOwner(id, req.user.id, readAnswer(req.body)));
}

// POST /api/still-available/check   (public, with the token from the email)
// in:  { token }
// out: 200 { listing: { id, title, type, status } }   400 not valid, 410 expired or already answered
export async function checkLink(req, res) {
  res.json(await service.checkLink(readToken(req.body)));
}

// POST /api/still-available/answer   (public, with the token from the email)
// in:  { token, answer }
// out: 200 { listingId, status, lastConfirmedAt }   400, 409 and 410 as above
export async function answerByLink(req, res) {
  res.json(await service.answerByLink(readToken(req.body), readAnswer(req.body)));
}

function readAnswer(body) {
  if (!ANSWERS.includes(body?.answer)) {
    throw httpError(400, `answer must be one of: ${ANSWERS.join(", ")}`);
  }
  return body.answer;
}

function readToken(body) {
  if (typeof body?.token !== "string" || body.token === "") {
    throw httpError(400, "This link is not complete or not valid");
  }
  return body.token;
}
