// Beside the title: the price, bedrooms, bathrooms, floors and area, in one row on computers.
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

function Fact({ label, value, note, large = false, className = "" }) {
  return (
    <div className={`flex min-w-0 flex-col ${className}`}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd
        className={`mt-1 font-semibold whitespace-nowrap tabular-nums ${
          large ? "text-3xl tracking-tight lg:text-2xl xl:text-3xl" : "text-xl leading-10"
        }`}
      >
        {value}
      </dd>
      {/* Always a line high, so the values stand level */}
      <dd className="text-sm text-muted sm:min-h-5">{note}</dd>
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
    <dl className="grid grid-cols-2 gap-y-4 sm:flex sm:gap-x-10">
      <Fact
        large
        label={PRICE_LABEL[type] ?? "Price"}
        value={
          <>
            {amount}
            {period && <span className="text-base font-normal text-muted">{period}</span>}
          </>
        }
        note={
          type === LISTING_TYPE.SALE && (
            <a href="#home-loan" className="link">
              About {formatPrice(emi)} / month with a loan
            </a>
          )
        }
        className="max-sm:col-span-2 sm:border-r sm:border-border sm:pr-10"
      />
      {counts.map((fact) => (
        <Fact
          key={fact.label}
          {...fact}
          className="max-sm:border-t max-sm:border-border max-sm:pt-4"
        />
      ))}
      {areaSqft > 0 && (
        <Fact
          label="Area"
          value={formatSqft(areaSqft)}
          note={`${formatLocalArea(areaSqft, district)}, ${Math.round(sqftToM2(areaSqft))}\u00a0m²`}
          // Phones: beside the last number, or over the whole line when that one is taken
          className="max-sm:border-t max-sm:border-border max-sm:pt-4 max-sm:last:even:col-span-2"
        />
      )}
    </dl>
  );
}
