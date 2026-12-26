// A booking in words, the same on every page:
//   bookingWords(stay)     -> { what: "Short stay, 2 nights", when: "1 to 3 Jan 2027" }
//   bookingWords(viewing)  -> { what: "Viewing", when: "Sun, 27 Dec 2026, morning" }
import { BOOKING_KIND } from "@realestate/shared";
import { dayRange, nightsBetween, shortDate } from "./dates.js";

export function bookingWords({ kind, date, viewingTime, checkOut }) {
  if (kind !== BOOKING_KIND.STAY) {
    const day = shortDate(date, true);
    return { what: "Viewing", when: viewingTime ? `${day}, ${viewingTime}` : day };
  }
  const nights = nightsBetween(date, checkOut);
  return {
    what: `Short stay, ${nights} ${nights === 1 ? "night" : "nights"}`,
    when: dayRange(date, checkOut),
  };
}
