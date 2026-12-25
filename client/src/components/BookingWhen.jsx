// The days of a booking and what it is, for tables: "1 to 3 Jan 2027" over "Short stay, 2 nights".
import { bookingWords } from "../utils/bookingWords.js";

export default function BookingWhen({ booking }) {
  const { what, when } = bookingWords(booking);
  return (
    <span className="inline-block min-w-28">
      {when}
      <span className="block text-muted">{what}</span>
    </span>
  );
}
