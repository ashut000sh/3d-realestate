// What the booking button of a listing says
import { LISTING_TYPE } from "@realestate/shared";

export const bookLabel = (listing) =>
  listing.type === LISTING_TYPE.SHORT_STAY ? "Book a stay" : "Book a viewing";
