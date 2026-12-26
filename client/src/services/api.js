// The ONE function that talks to the backend. Pages never call fetch() directly:
// they call a function from services/<module>.service.js, which calls request().
// API broken for everyone? Look here first.
import { API_URL } from "../utils/apiUrl.js";

const TOKEN_KEY = "token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Nobody answered: no internet, or the server is starting again. Our own server always answers with
// { error }, so a 502 to 504 (or 52x from Cloudflare) without one comes from something in between.
const isNoAnswer = (status, data) => status >= 502 && status <= 530 && !data.error;

// Reading is safe to repeat, so it is tried again after these pauses. Sending is not: a second try
// could book or pay twice.
const PAUSES_MS = [500, 1500, 3000];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Did the last request get no answer at all? components/EmptyState.jsx then waits for the server.
let unreachable = false;
export const isUnreachable = () => unreachable;

// One quiet question: is Aawas there again?
export const isBack = () =>
  fetch(new URL("/api/health", API_URL), { cache: "no-store" }).then(
    (res) => res.ok,
    () => false,
  );

export async function request(method, path, { body, query } = {}) {
  const url = new URL(path, API_URL);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== "") url.searchParams.set(key, value);
    });
  }

  // File uploads: pass a FormData as body and the browser sets the right headers itself.
  const isForm = body instanceof FormData;
  const token = tokenStore.get();
  const ask = async () => {
    const res = await fetch(url, {
      method,
      headers: {
        ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    }).catch(() => null); // fetch only fails when there is no answer at all
    if (!res) return null;
    const data = await res.json().catch(() => ({}));
    return isNoAnswer(res.status, data) ? null : { res, data };
  };

  let answer = await ask();
  for (const pause of method === "GET" ? PAUSES_MS : []) {
    if (answer) break;
    await wait(pause);
    answer = await ask();
  }
  unreachable = !answer;
  if (!answer) {
    throw new Error("Aawas cannot be reached. Check your internet connection and try again.");
  }

  const { res, data } = answer;
  if (!res.ok) {
    const error = new Error(data.error ?? "Something went wrong on our side. Please try again.");
    error.status = res.status;
    error.data = data; // extra fields, e.g. login's 403 { error, userId }
    throw error;
  }
  return data;
}
