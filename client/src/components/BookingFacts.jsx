// A booking as a short list of facts, like a receipt: home, days, price and where it stands.
// <BookingFacts booking={booking} />
import { bookingWords } from "../utils/bookingWords.js";
import { formatPrice } from "../utils/formatPrice.js";
import BookingStatus from "./BookingStatus.jsx";

export default function BookingFacts({ booking }) {
  const { what, when } = bookingWords(booking);
  const paid = typeof booking.totalPrice === "number"; // only stays cost something
  const facts = [
    ["Home", booking.listing.title],
    ["Booking", what],
    ["When", when],
    ["Price", paid ? formatPrice(booking.totalPrice) : "Free"],
    ["Status", <BookingStatus key="status" booking={booking} />],
  ];
  return (
    <dl className="border-t border-border text-left">
      {facts.map(([name, value]) => (
        <div
          key={name}
          className="flex items-start justify-between gap-6 border-b border-border py-3"
        >
          <dt className="text-muted">{name}</dt>
          <dd className="min-w-0 text-right font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
