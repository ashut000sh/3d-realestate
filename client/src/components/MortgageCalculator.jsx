// Home loan (EMI) calculator: price, down payment, interest rate and years in;
// the monthly instalment, total interest and a year-by-year table out.
// Used on for-sale listings (price filled in) and on its own page (ROUTES.MORTGAGE).
// <MortgageCalculator initialPrice={9500000} />
// <MortgageCalculator initialPrice={9500000} headingLevel="h1" />   on its own page
// The maths is in shared/mortgage.js (unit tested). Nothing is sent to the server.
import { useId, useState } from "react";
import { MORTGAGE, loanSummary, yearlySchedule } from "@realestate/shared";
import { formatCompactPrice, formatPrice } from "../utils/formatPrice.js";
import Icon from "./Icon.jsx";

// Loan vs interest in the bar. Checked with the dataviz palette validator
// (lightness, chroma, colour-blind separation, 3:1 contrast on white): all pass.
const LOAN_COLOR = "#1f8466";
const INTEREST_COLOR = "#b8893a";

const DOWN_PAYMENT_STEPS = { min: 0, max: 90, step: 5 };
const RATE_RANGE = { min: 1, max: MORTGAGE.MAX_RATE, step: 0.25 };

export default function MortgageCalculator({ initialPrice = "", headingLevel = "h2" }) {
  const id = useId();
  const startPrice = initialPrice ? String(Math.round(Number(initialPrice))) : "";
  // Text boxes keep what is typed (even half a number); the maths clamps it
  const [price, setPrice] = useState(startPrice);
  const [downPaymentPct, setDownPaymentPct] = useState(MORTGAGE.DEFAULT_DOWN_PAYMENT_PCT);
  const [rate, setRate] = useState(String(MORTGAGE.DEFAULT_RATE));
  const [years, setYears] = useState(MORTGAGE.DEFAULT_YEARS);

  const s = loanSummary({ price, downPaymentPct, ratePct: rate, years });
  const rateNumber = Number(rate);
  const rateInvalid = rate === "" || !Number.isFinite(rateNumber) || rateNumber < 0;
  const ready = s.loan > 0;
  const Heading = headingLevel;

  return (
    <section id="home-loan" className="card space-y-6 p-6 sm:p-7" aria-labelledby={`${id}-title`}>
      <div>
        <Heading
          id={`${id}-title`}
          className={headingLevel === "h1" ? "page-title" : "display text-2xl text-ink"}
        >
          Home loan estimate
        </Heading>
        <p className="mt-1.5 text-sm text-muted">
          See what you'd pay each month if you buy with a bank loan. Change any number.
        </p>
      </div>

      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`${id}-price`}>
            Home price (Rs.)
          </label>
          <input
            id={`${id}-price`}
            type="number"
            inputMode="numeric"
            min="0"
            step="100000"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="e.g. 9500000"
            className="field"
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 text-xs">
            {/* Long numbers are hard to read in the box: say it the Nepali way too */}
            <span className="text-muted" data-testid="price-words">
              {s.price > 0 && `${formatPrice(s.price)} · ${formatCompactPrice(s.price)}`}
            </span>
            {startPrice && price !== startPrice && (
              <button
                type="button"
                onClick={() => setPrice(startPrice)}
                className="font-medium text-primary hover:underline"
              >
                Back to the asking price
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="label" htmlFor={`${id}-down`}>
            Down payment{" "}
            <span className="font-semibold text-ink">
              {s.downPaymentPct}% · {formatPrice(s.downPayment)}
            </span>
          </label>
          <input
            id={`${id}-down`}
            type="range"
            {...DOWN_PAYMENT_STEPS}
            value={downPaymentPct}
            onChange={(e) => setDownPaymentPct(Number(e.target.value))}
            className="mt-2 w-full accent-[var(--color-primary)]"
          />
          <p className="mt-1 text-xs text-muted">
            Banks lend only part of the price. You pay the rest yourself.
          </p>
        </div>

        <div>
          <label className="label" htmlFor={`${id}-rate`}>
            Interest rate (% a year)
          </label>
          <div className="flex items-center gap-3">
            <input
              id={`${id}-rate`}
              type="number"
              inputMode="decimal"
              min="0"
              max={MORTGAGE.MAX_RATE}
              step="0.05"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              aria-invalid={rateInvalid || undefined}
              className={`field w-24 shrink-0 ${rateInvalid ? "field-error" : ""}`}
            />
            <input
              type="range"
              {...RATE_RANGE}
              value={Number.isFinite(rateNumber) ? rateNumber : MORTGAGE.DEFAULT_RATE}
              onChange={(e) => setRate(e.target.value)}
              aria-label="Interest rate slider"
              className="w-full accent-[var(--color-primary)]"
            />
          </div>
          <p className="mt-1 text-xs text-muted">Ask your bank for its current home loan rate.</p>
        </div>

        <div>
          <label className="label" htmlFor={`${id}-years`}>
            Loan length <span className="font-semibold text-ink">{s.years} years</span>
          </label>
          <input
            id={`${id}-years`}
            type="range"
            min="1"
            max={MORTGAGE.MAX_YEARS}
            step="1"
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            className="mt-2 w-full accent-[var(--color-primary)]"
          />
        </div>
      </div>

      {ready ? (
        <Result summary={s} />
      ) : (
        <p className="rounded-xl bg-sand/60 px-4 py-3 text-sm text-muted">
          {s.price > 0
            ? "With a 100% down payment there's nothing to borrow."
            : "Enter a home price to see the monthly payment."}
        </p>
      )}

      <p className="flex gap-2 text-xs text-muted">
        <Icon name="info" className="mt-px h-4 w-4 shrink-0" />
        An estimate only, not a loan offer. Your bank's rate, fees and how much it will lend decide
        the real numbers.
      </p>
    </section>
  );
}

function Result({ summary: s }) {
  const loanShare = s.totalPaid > 0 ? (s.loan / s.totalPaid) * 100 : 100;
  const parts = [
    { key: "loan", label: "Loan you repay", value: s.loan, color: LOAN_COLOR, share: loanShare },
    {
      key: "interest",
      label: "Interest",
      value: s.totalInterest,
      color: INTEREST_COLOR,
      share: 100 - loanShare,
    },
  ].filter((part) => part.value > 0.5);

  return (
    <div className="space-y-5 rounded-2xl bg-sand/50 p-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-sm text-muted">Monthly payment (EMI)</p>
          <p className="display mt-1 text-4xl text-ink" data-testid="emi">
            {formatPrice(s.emi)}
            <span className="ml-1 text-base text-muted">/ month</span>
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
          <dt className="text-muted">Loan amount</dt>
          <dd className="text-right font-semibold text-ink">{formatPrice(s.loan)}</dd>
          <dt className="text-muted">Total interest</dt>
          <dd className="text-right font-semibold text-ink">{formatPrice(s.totalInterest)}</dd>
          <dt className="text-muted">Total you pay the bank</dt>
          <dd className="text-right font-semibold text-ink">{formatPrice(s.totalPaid)}</dd>
        </dl>
      </div>

      {/* Where the money goes: loan vs interest, 2px surface gap between the parts */}
      <figure>
        <div
          className="flex h-3 w-full gap-[2px]"
          role="img"
          aria-label={parts
            .map((p) => `${p.label} ${formatPrice(p.value)} (${Math.round(p.share)}%)`)
            .join(", ")}
        >
          {parts.map((part, i) => (
            <div
              key={part.key}
              title={`${part.label}: ${formatPrice(part.value)} (${Math.round(part.share)}%)`}
              className={`h-full ${i === 0 ? "rounded-l-[4px]" : ""} ${i === parts.length - 1 ? "rounded-r-[4px]" : ""}`}
              style={{ width: `${part.share}%`, backgroundColor: part.color }}
            />
          ))}
        </div>
        <figcaption className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-text">
          {parts.map((part) => (
            <span key={part.key} className="inline-flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-[3px]"
                style={{ backgroundColor: part.color }}
                aria-hidden="true"
              />
              {part.label} <span className="font-semibold text-ink">{Math.round(part.share)}%</span>
            </span>
          ))}
        </figcaption>
      </figure>

      <YearByYear summary={s} />
    </div>
  );
}

function YearByYear({ summary: s }) {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)} className="group">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <Icon name="chevronDown" className="h-4 w-4 transition group-open:rotate-180" /> Year by
        year
      </summary>
      {/* Only built when opened: up to 30 rows */}
      {open && (
        <div className="mt-3 max-h-72 overflow-auto rounded-xl bg-surface ring-1 ring-border">
          <table className="w-full text-right text-sm tabular-nums">
            <thead className="sticky top-0 bg-surface text-xs text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-medium">
                  Year
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  To the loan
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Interest
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Still owed
                </th>
              </tr>
            </thead>
            <tbody>
              {yearlySchedule(s.loan, s.ratePct, s.years).map((row) => (
                <tr key={row.year} className="border-t border-border">
                  <th scope="row" className="px-3 py-1.5 text-left font-medium text-ink">
                    {row.year}
                  </th>
                  <td className="px-3 py-1.5">{formatCompactPrice(row.principalPaid)}</td>
                  <td className="px-3 py-1.5">{formatCompactPrice(row.interestPaid)}</td>
                  <td className="px-3 py-1.5">
                    {row.balance < 0.5 ? "Paid off" : formatCompactPrice(row.balance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
