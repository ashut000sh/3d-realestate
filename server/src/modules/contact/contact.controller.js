// CONTACT controllers: read the request, call the service, send the response.
import { CONTACT, CONTACT_TOPIC } from "@realestate/shared";
import { readViewer } from "../../middleware/auth.js";
import { httpError } from "../../middleware/errorHandler.js";
import * as service from "./contact.service.js";

const TOPICS = Object.values(CONTACT_TOPIC);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readText(value, label, max) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw httpError(400, `${label} is missing`);
  if (text.length > max) throw httpError(400, `${label} can be at most ${max} characters`);
  return text;
}

// POST /api/contact   (public; with a token the message is tied to the account)
// in:  { fullName, email, topic, message }   topic: CONTACT_TOPIC
// out: 201 { sent: true } · 400 bad input · 429 too many this hour
export async function send(req, res) {
  const { fullName, email, topic, message } = req.body ?? {};
  const fields = {
    // On one line: it is shown in a list and used in the subject of the answer
    fullName: readText(fullName, "Your name", CONTACT.NAME_MAX_LENGTH).replace(/\s+/g, " "),
    email: readText(email, "Your email", CONTACT.EMAIL_MAX_LENGTH),
    message: readText(message, "Your message", CONTACT.MESSAGE_MAX_LENGTH),
    topic,
  };
  if (!EMAIL_PATTERN.test(fields.email)) throw httpError(400, "Enter a valid email address");
  if (!TOPICS.includes(topic)) throw httpError(400, "Choose what your message is about");
  const viewer = await readViewer(req);
  await service.saveMessage(viewer?.id ?? null, fields);
  res.status(201).json({ sent: true });
}

// GET /api/admin/messages?status=waiting|answered   (admin; default waiting)
// out: 200 { items: ContactMessage[] }
export async function list(req, res) {
  const status = req.query.status ?? "waiting";
  if (status !== "waiting" && status !== "answered") {
    throw httpError(400, "status must be waiting or answered");
  }
  res.json(await service.listMessages(status === "answered"));
}

// PATCH /api/admin/messages/:id   (admin): it was answered by email
// out: 200 { message: ContactMessage } · 404
export async function markAnswered(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, "id must be a positive number");
  res.json(await service.markAnswered(id, req.user.id));
}
