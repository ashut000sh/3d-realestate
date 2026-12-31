// "Walk together": two people in the same 3D tour at the same time. Events: shared/socket-events.js.
//
// The walks live only in the memory of the server. Nothing is saved: a walk is gone when both have
// left or after two hours, and its link stops working. Guests need no account, only the code and a name.
import { randomInt } from "node:crypto";
import {
  TOGETHER_EVENTS as EVENTS,
  TOGETHER_LIMITS as LIMITS,
  TOGETHER_MODE,
  TOGETHER_NAMESPACE,
  TOUR_TIME,
} from "@realestate/shared";
import { getVisibleListing } from "../listings/listings.service.js";

const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789"; // none that look alike
const CODE_LENGTH = 12;
const MAX_WALKS = 200;
const TRIES = { max: 20, windowMs: 60_000 }; // starting and joining, per visitor
const GRACE_MS = 45_000; // a lost connection may come back
const TIMES = new Set(Object.values(TOUR_TIME));
const MODES = new Set(Object.values(TOGETHER_MODE));

const newCode = () =>
  Array.from({ length: CODE_LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join("");

// Text from a visitor: one line, no control characters, not too long
const clean = (value, max) =>
  typeof value === "string"
    ? value
        .replace(/\p{C}+/gu, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max)
    : "";

const isPlace = (value) =>
  Array.isArray(value) &&
  value.length === 3 &&
  value.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) < 10_000);

// So many times in so many milliseconds, for one connection or one visitor
function limiter(max, windowMs) {
  let from = 0;
  let count = 0;
  return (now = Date.now()) => {
    if (now - from >= windowMs) [from, count] = [now, 0];
    count += 1;
    return count <= max;
  };
}

// findListing: replaced in the tests
export function registerTogetherSocket(
  io,
  { findListing = getVisibleListing, graceMs = GRACE_MS } = {},
) {
  const space = io.of(TOGETHER_NAMESPACE);
  const walks = new Map(); // code -> { listingId, time, people: Map(id -> name), endsAt, timer }
  const visitors = new Map(); // address -> limiter

  const list = (walk) => [...walk.people].map(([id, name]) => ({ id, name }));
  const end = (code) => {
    clearTimeout(walks.get(code)?.timer);
    walks.delete(code);
    space.in(code).disconnectSockets(true);
  };
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [code, walk] of walks) if (walk.endsAt <= now) end(code);
    visitors.clear();
  }, 60_000);
  sweep.unref?.();

  space.on("connection", (socket) => {
    const address = socket.handshake.address ?? "unknown";
    if (!visitors.has(address)) visitors.set(address, limiter(TRIES.max, TRIES.windowMs));
    const mayTry = visitors.get(address);
    const mayMove = limiter(LIMITS.POSES_PER_SECOND * 2, 1000);
    const mayTalk = limiter(8, 5000);
    let code = null;

    const walk = () => walks.get(code);
    const others = () => socket.to(code);

    function enter(newOne, name) {
      code = newOne;
      const here = walk();
      clearTimeout(here.timer);
      here.people.set(socket.id, name);
      socket.join(code);
      others().emit(EVENTS.PEOPLE, { people: list(here) });
      return {
        code,
        listingId: here.listingId,
        you: socket.id,
        people: list(here),
        time: here.time,
      };
    }

    function leave() {
      const here = walk();
      const left = code;
      code = null;
      if (!here) return;
      here.people.delete(socket.id);
      socket.leave(left);
      space.to(left).emit(EVENTS.PEOPLE, { people: list(here) });
      if (here.people.size === 0) {
        here.timer = setTimeout(() => end(left), graceMs);
        here.timer.unref?.();
      }
    }

    socket.on(EVENTS.START, async (payload, answer) => {
      if (typeof answer !== "function") return;
      const name = clean(payload?.name, LIMITS.NAME);
      const listingId = Number(payload?.listingId);
      if (!mayTry()) return answer({ error: "Too many tries. Please wait a minute." });
      if (!name) return answer({ error: "Please enter your name" });
      if (code) return answer({ error: "You are already walking together" });
      if (walks.size >= MAX_WALKS) return answer({ error: "Please try again later" });
      try {
        // Only homes that everybody may see
        const listing =
          Number.isInteger(listingId) && listingId > 0 ? await findListing(listingId, null) : null;
        if (!listing) return answer({ error: "This home was not found" });
      } catch (err) {
        if (err.status && err.status < 500) return answer({ error: "This home was not found" });
        console.error("together socket:", err);
        return answer({ error: "Something went wrong" });
      }
      const fresh = newCode();
      walks.set(fresh, {
        listingId,
        time: TIMES.has(payload?.time) ? payload.time : TOUR_TIME.DAY,
        people: new Map(),
        endsAt: Date.now() + LIMITS.HOURS * 3_600_000,
        timer: null,
      });
      return answer(enter(fresh, name));
    });

    socket.on(EVENTS.JOIN, (payload, answer) => {
      if (typeof answer !== "function") return;
      const name = clean(payload?.name, LIMITS.NAME);
      const wanted = clean(payload?.code, CODE_LENGTH);
      if (!mayTry()) return answer({ error: "Too many tries. Please wait a minute." });
      if (!name) return answer({ error: "Please enter your name" });
      if (code) return answer({ error: "You are already walking together" });
      const found = walks.get(wanted);
      if (!found || found.endsAt <= Date.now())
        return answer({ error: "This walk has ended. Ask for a new link." });
      if (found.people.size >= LIMITS.PEOPLE)
        return answer({ error: "Two people are already walking here" });
      return answer(enter(wanted, name));
    });

    // Volatile: a place that arrives late is worth nothing, the next one is on its way
    socket.on(EVENTS.POSE, (payload) => {
      if (!walk() || !mayMove() || !isPlace(payload?.p) || !isPlace(payload?.d)) return;
      others().volatile.emit(EVENTS.POSE, {
        p: payload.p,
        d: payload.d,
        mode: MODES.has(payload.mode) ? payload.mode : TOGETHER_MODE.OUTSIDE,
        spot: clean(payload.spot, 60) || null,
      });
    });

    socket.on(EVENTS.TIME, (payload) => {
      if (!walk() || !mayTalk() || !TIMES.has(payload?.time)) return;
      walk().time = payload.time;
      others().emit(EVENTS.TIME, { time: payload.time });
    });

    socket.on(EVENTS.POINT, (payload) => {
      if (!walk() || !mayTalk() || !isPlace(payload?.p)) return;
      others().emit(EVENTS.POINT, { p: payload.p });
    });

    socket.on(EVENTS.MESSAGE, (payload) => {
      const text = clean(payload?.text, LIMITS.MESSAGE);
      if (!walk() || !text || !mayTalk()) return;
      const name = walk().people.get(socket.id);
      space.to(code).emit(EVENTS.MESSAGE, { from: socket.id, name, text });
    });

    socket.on(EVENTS.LEAVE, leave);
    socket.on("disconnect", leave);
  });

  return { walks, stop: () => clearInterval(sweep) };
}
