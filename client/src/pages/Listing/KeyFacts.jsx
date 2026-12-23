// The row under the photos: price, bedrooms, bathrooms, floors and area.
// <KeyFacts listing={listing} />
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
import { formatPrice, priceParts } from "../../utils/formatPrice.js";

const PRICE_LABEL = {
  [LISTING_TYPE.SALE]: "Asking price",
  [LISTING_TYPE.RENT]: "Rent",
  [LISTING_TYPE.SHORT_STAY]: "Price",
};

function Fact({ label, value, note, className = "" }) {
  return (
    <div className={`flex min-w-0 flex-col bg-surface p-4 sm:flex-1 ${className}`}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd>
      {note && <dd className="text-sm text-muted">{note}</dd>}
    </div>
  );
}

export default function KeyFacts({ listing }) {
  const { type, price, areaSqft, district } = listing;
  const { amount, period } = priceParts(price, type);
  // "About Rs. X / month" under the price: the home loan calculator's starting numbers
  const { emi } = loanSummary({
    price,
    downPaymentPct: MORTGAGE.DEFAULT_DOWN_PAYMENT_PCT,
    ratePct: MORTGAGE.DEFAULT_RATE,
    years: MORTGAGE.DEFAULT_YEARS,
  });

  const counts = [
    { label: "Bedrooms", value: listing.bedrooms },
    { label: "Bathrooms", value: listing.bathrooms },
    { label: "Floors", value: listing.floors },
  ].filter((fact) => fact.value > 0);

  return (
    // The 1px gaps show the grey behind as thin lines between the facts
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border sm:flex">
      <Fact
        label={PRICE_LABEL[type] ?? "Price"}
        value={
          <>
            <span className="text-xl">{amount}</span>
            {period && <span className="text-sm font-normal text-muted">{period}</span>}
          </>
        }
        note={
          type === LISTING_TYPE.SALE && (
            <a href="#home-loan" className="link">
              About {formatPrice(emi)} / month with a loan
            </a>
          )
        }
        className="col-span-2 sm:flex-[2.4]"
      />
      {counts.map((fact) => (
        <Fact key={fact.label} {...fact} />
      ))}
      {areaSqft > 0 && (
        <Fact
          label="Area"
          value={formatSqft(areaSqft)}
          note={`${formatLocalArea(areaSqft, district)}, ${Math.round(sqftToM2(areaSqft))} m²`}
          className={`sm:flex-[1.8] ${counts.length % 2 ? "" : "col-span-2"}`}
        />
      )}
    </dl>
  );
}
