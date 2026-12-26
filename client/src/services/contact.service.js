// Frontend side of the CONTACT module. Shapes: docs/API.md -> CONTACT.
import { API, buildPath } from "@realestate/shared";
import { request } from "./api.js";

// form: { fullName, email, topic, message }
export const sendMessage = (form) => request("POST", API.CONTACT.SEND, { body: form });

// Admin only. status: "waiting" | "answered"
export const getMessages = (status) =>
  request("GET", API.CONTACT.LIST, { query: { status } }).then((d) => d.items);
export const markAnswered = (id) =>
  request("PATCH", buildPath(API.CONTACT.ANSWERED, { id })).then((d) => d.message);
