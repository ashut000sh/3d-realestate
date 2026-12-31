// The price with what it would cost a month. <PriceBlock listing={listing} />
import { LISTING_TYPE, MORTGAGE, loanSummary } from "@realestate/shared";
import { formatPrice, priceParts } from "../../utils/formatPrice.js";

const PRICE_LABEL = {
  [LISTING_TYPE.SALE]: "Asking price",
  [LISTING_TYPE.RENT]: "Rent",
  [LISTING_TYPE.SHORT_STAY]: "Price",
};

export default function PriceBlock({ listing, className = "" }) {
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
