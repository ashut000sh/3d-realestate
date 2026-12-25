// Calendar dates as "YYYY-MM-DD" strings. Plain strings compare correctly ("2026-12-01" <
// "2026-12-15") and never shift by a day because of time zones. Maths is done in UTC.

const pad = (n) => String(n).padStart(2, "0");
const toIso = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const parse = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

// Today in the user's own time zone (Nepal), plus `days`
export function localToday(days = 0) {
  const now = new Date();
  return toIso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + days)));
}

export function addDays(iso, days) {
  const d = parse(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toIso(d);
}

// First day of the month `months` after the month of `iso`: ("2026-11-26", 1) -> "2026-12-01"
export function addMonths(iso, months) {
  const d = parse(iso);
  return toIso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1)));
}

export const startOfMonth = (iso) => `${iso.slice(0, 7)}-01`;

export function nightsBetween(from, to) {
  return Math.round((parse(to) - parse(from)) / 86_400_000);
}

// Grid for one month, weeks starting on Sunday (as on Nepali calendars).
// Returns an array of 7-day weeks; days outside the month are null.
export function monthGrid(monthStart) {
  const first = parse(monthStart);
  const daysInMonth = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const cells = Array(first.getUTCDay()).fill(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(`${monthStart.slice(0, 8)}${pad(day)}`);
  while (cells.length % 7) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

// "2026-12-01" -> "December 2026"
export const monthLabel = (iso) =>
  parse(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

// "2026-12-20" -> "Sun, 20 Dec"   (withYear: "Sun, 20 Dec 2026")
export const shortDate = (iso, withYear = false) =>
  parse(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });

// "2026-12-20" -> { weekday: "Sun", day: "20", month: "Dec" }, for a day drawn as a tile
export function dayParts(iso) {
  const part = (name, style) =>
    parse(iso).toLocaleDateString("en-GB", { [name]: style, timeZone: "UTC" });
  return {
    weekday: part("weekday", "short"),
    day: part("day", "numeric"),
    month: part("month", "short"),
  };
}

// "2027-08-10" -> "10 Aug 2027" (no time zone shift: built from the parts)
export function prettyDay(iso) {
  return parse(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// "2026-11-02" -> "2 Nov"
export const dayMonth = (iso) =>
  parse(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

// From one day to another, without repeating the month or the year:
// "1 to 3 Jan 2027", "30 Nov to 2 Dec 2026", "30 Dec 2026 to 2 Jan 2027"
export function dayRange(from, to) {
  if (from.slice(0, 4) !== to.slice(0, 4)) return `${prettyDay(from)} to ${prettyDay(to)}`;
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${sameMonth ? Number(from.slice(8)) : dayMonth(from)} to ${prettyDay(to)}`;
}

// A moment ("2026-12-21T04:15:00.000Z") in the user's own time zone
// momentDay -> "21 Dec 2026"      momentTime -> "21 Dec 2026, 10:00"
export const momentDay = (moment) =>
  new Date(moment).toLocaleDateString("en-GB", { dateStyle: "medium" });
export const momentTime = (moment) =>
  new Date(moment).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
// dayAgo -> "today", "yesterday" or "3 days ago", by the calendar
export function dayAgo(moment) {
  const days = nightsBetween(momentInput(moment).slice(0, 10), localToday());
  return days < 1 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}
// momentInput -> "2026-12-21T10:00", for <input type="datetime-local">
export function momentInput(moment) {
  const d = new Date(moment);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}
