// Prices in Nepali style: 32500000 -> "Rs. 3,25,00,000".
// Pass the listing type to add "/ month" (rent) or "/ night" (short stay).
//   formatPrice(32500000)                       -> "Rs. 3,25,00,000"
//   formatPrice(25000, LISTING_TYPE.RENT)       -> "Rs. 25,000 / month"
//   formatPrice(4500, LISTING_TYPE.SHORT_STAY)  -> "Rs. 4,500 / night"
import { LISTING_TYPE } from "@realestate/shared";

const NUMBER_FORMAT = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

const SUFFIX = {
  [LISTING_TYPE.RENT]: " / month",
  [LISTING_TYPE.SHORT_STAY]: " / night",
};

export function formatPrice(price, type) {
  const { amount, period } = priceParts(price, type);
  return amount + period;
}

// The same in two parts, for places that show " / month" smaller than the price:
//   priceParts(25000, LISTING_TYPE.RENT)        -> { amount: "Rs. 25,000", period: " / month" }
export function priceParts(price, type) {
  if (price === null || price === undefined || Number.isNaN(Number(price)))
    return { amount: "Price on request", period: "" };
  return { amount: `Rs. ${NUMBER_FORMAT.format(Number(price))}`, period: SUFFIX[type] ?? "" };
}

// Short form for map tags: 32500000 -> "Rs. 3.25 Cr", 750000 -> "Rs. 7.5 L", 25000 -> "Rs. 25K"
// (Cr = crore = 1,00,00,000 and L = lakh = 1,00,000, how prices are said in Nepal)
export function formatCompactPrice(price) {
  const value = Number(price);
  if (!Number.isFinite(value)) return "–";
  const trim = (n) => String(Number(n.toFixed(2)));
  if (value >= 1e7) return `Rs. ${trim(value / 1e7)} Cr`;
  if (value >= 1e5) return `Rs. ${trim(value / 1e5)} L`;
  if (value >= 1e3) return `Rs. ${trim(value / 1e3)}K`;
  return `Rs. ${value}`;
}

// Short labels for listing types, used on badges and tabs
export const LISTING_TYPE_LABEL = {
  [LISTING_TYPE.SALE]: "For sale",
  [LISTING_TYPE.RENT]: "For rent",
  [LISTING_TYPE.SHORT_STAY]: "Short stay",
};
