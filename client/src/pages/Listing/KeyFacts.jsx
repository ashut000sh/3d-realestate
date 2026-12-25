// The price, and the numbers people compare first.
// <PriceBlock listing={listing} />   the price with what it would cost a month
// <KeyFacts listing={listing} />     bedrooms, bathrooms, floors and area, one tile for each. On phones
//                                    the counts share a row and the area has its own.
// The area is given in sq ft, in the local unit (ropani-aana or bigha-kattha-dhur, by district)
// and in square metres (shared/area.js).
import {
  LISTING_TYPE,
  MORTGAGE,
  formatLocalArea,
  formatSqft,
  loanSummary,
  sqftToM2,
} from "@realestate/shared";
import Icon from "../../components/Icon.jsx";
import { formatPrice, priceParts } from "../../utils/formatPrice.js";

const PRICE_LABEL = {
  [LISTING_TYPE.SALE]: "Asking price",
  [LISTING_TYPE.RENT]: "Rent",
  [LISTING_TYPE.SHORT_STAY]: "Price",
};

export function PriceBlock({ listing, className = "" }) {
  const { type, price } = listing;
  const { amount, period } = priceParts(price, type);
  // "About Rs. X / month" under the price: the home loan calculator's starting numbers
  const { emi } = loanSummary({
    price,
    downPaymentPct: MORTGAGE.DEFAULT_DOWN_PAYMENT_PCT,
    ratePct: MORTGAGE.DEFAULT_RATE,
    years: MORTGAGE.DEFAULT_YEARS,
  });
  return (
    <div className={className}>
      <p className="text-sm font-medium text-muted">{PRICE_LABEL[type] ?? "Price"}</p>
      <p className="mt-0.5 text-3xl font-semibold tracking-tight text-ink tabular-nums">
        <span className="whitespace-nowrap">{amount}</span>
        {period && (
          <span className="text-base font-normal tracking-normal text-muted">{period}</span>
        )}
      </p>
      {type === LISTING_TYPE.SALE && (
        <a
          href="#home-loan"
          className="link relative mt-1 inline-block text-sm before:absolute before:inset-x-0 before:-inset-y-3"
        >
          About {formatPrice(emi)} / month with a loan
        </a>
      )}
    </div>
  );
}

const words = (count, one) => (count === 1 ? one : `${one}s`);

export default function KeyFacts({ listing, className = "" }) {
  const { areaSqft, district } = listing;
  const facts = [
    { icon: "bed", label: words(listing.bedrooms, "Bedroom"), value: listing.bedrooms },
    { icon: "bath", label: words(listing.bathrooms, "Bathroom"), value: listing.bathrooms },
    { icon: "floors", label: words(listing.floors, "Floor"), value: listing.floors },
  ].filter((fact) => fact.value > 0);
  if (areaSqft > 0) {
    facts.push({
      icon: "area",
      label: "Area",
      value: formatSqft(areaSqft),
      note: `${formatLocalArea(areaSqft, district)}, ${Math.round(sqftToM2(areaSqft))}\u00a0m²`,
    });
  }
  if (facts.length === 0) return null;

  return (
    <ul className={`flex flex-wrap gap-2 sm:gap-3 ${className}`}>
      {facts.map((fact) => (
        <li
          key={fact.label}
          className={`flex min-w-0 flex-1 gap-x-3 gap-y-2 rounded-card bg-surface p-3 shadow-soft ring-1 ring-ink/5 sm:items-center sm:p-4 ${
            fact.note ? "items-center max-sm:basis-full sm:flex-[1.7]" : "max-sm:flex-col"
          }`}
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
            <Icon name={fact.icon} className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="text-xl font-semibold tracking-tight whitespace-nowrap text-ink tabular-nums">
              {fact.value}
            </p>
            <p className="text-sm text-muted">{fact.note ?? fact.label}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
