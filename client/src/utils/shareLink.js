// Share links point at the API server's /share/listings/:id page (not the React app), because
// only that page can give WhatsApp, Viber, Messenger and Facebook a preview with the listing's
// photo, title and price. It then sends people on to the listing (or its 3D tour).
import { SHARE, TOUR_TIME, buildPath } from "@realestate/shared";
import { ROUTES, buildRoute } from "../constants/routes.js";
import { API_URL } from "./apiUrl.js";
import { formatPrice } from "./formatPrice.js";

// shareLink(7) -> "http://localhost:4000/share/listings/7"; { tour: true } adds ?view=tour,
// { tour: true, time: "evening" } opens the tour at that time of day
export function shareLink(listingId, { tour = false, time = TOUR_TIME.DAY } = {}) {
  const url = new URL(buildPath(SHARE.LISTING, { id: listingId }), API_URL);
  if (tour) url.searchParams.set("view", "tour");
  if (tour && time !== TOUR_TIME.DAY) url.searchParams.set("time", time);
  return url.href;
}

// "3BHK house in Budhanilkantha · Rs. 2,75,00,000 · Walk through it in 3D"
export function shareText(listing) {
  return [
    listing.title,
    formatPrice(listing.price, listing.type),
    listing.tourUrl || listing.hasTour ? "Walk through it in 3D" : "See it on Aawas",
  ].join(" · ");
}

// The invitation to a 3D tour of two people (pages/Tour/Together.jsx). Not a /share/ link: the code in it
// is only for the person it is sent to
export const togetherLink = (listingId, code) =>
  `${window.location.origin}${buildRoute(ROUTES.TOUR, { id: listingId })}?together=${code}`;

// The exact place of a home in Google Maps. It opens on every phone and computer, also for people who
// have never seen Aawas, and shows the way there
export const mapLink = ({ lat, lng }) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
