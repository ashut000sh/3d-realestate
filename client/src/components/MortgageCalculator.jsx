// Home loan (EMI) calculator: price, down payment, interest rate and years in;
// the monthly instalment, total interest and a year-by-year table out.
// Used on for-sale listings (price filled in) and on its own page (ROUTES.MORTGAGE).
// <MortgageCalculator initialPrice={9500000} />
// <MortgageCalculator initialPrice={9500000} title={null} />   on its own page, which has a title
// The maths is in shared/mortgage.js (unit tested). Nothing is sent to the server.
import { useId, useState } from "react";
import { MORTGAGE, loanSummary, yearlySchedule } from "@realestate/shared";
import { formatCompactPrice, formatPrice } from "../utils/formatPrice.js";
import Icon from "./Icon.jsx";
import Input from "./Input.jsx";
import Table from "./Table.jsx";

const DOWN_PAYMENT_STEPS = { min: 0, max: 90, step: 5 };
const RATE_RANGE = { min: 1, max: MORTGAGE.MAX_RATE, step: 0.25 };
const YEAR_RANGE = { min: 1, max: MORTGAGE.MAX_YEARS, step: 1 };

// A slider with its label on the left and the chosen value on the right
function Slider({ id, label, valueText, hint, ...props }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <span className="font-semibold tabular-nums">{valueText}</span>
      </div>
      <input
        id={id}
        type="range"
        aria-valuetext={valueText}
        className="mt-1 h-11 w-full cursor-pointer accent-primary"
        {...props}
      />
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  );
}

// Computers: a quiet panel beside the fields. Phones: under a line, because the frame is close by.
const RESULT =
  "sm:rounded-md sm:bg-background sm:p-6 max-sm:border-t max-sm:border-border max-sm:pt-6";

export default function MortgageCalculator({ initialPrice = "", title = "Home loan estimate" }) {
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

  return (
    // @container: two columns when there is room for them, wherever the calculator stands
    <section
      id="home-loan"
      className="@container card scroll-mt-24 lg:p-10"
      aria-labelledby={title ? `${id}-title` : undefined}
      aria-label={title ? undefined : "Home loan calculator"}
    >
      {title && (
        <div className="mb-6">
          <h2 id={`${id}-title`} className="section-title">
            {title}
          </h2>
          <p className="mt-1 text-muted">
            What you would pay each month if you buy with a bank loan. You can change every number.
          </p>
        </div>
      )}

      <div className="grid gap-8 @3xl:grid-cols-2">
        <div className="space-y-6">
          <div>
            <Input
              id={`${id}-price`}
              label="Home price (Rs.)"
              type="number"
              inputMode="numeric"
              min="0"
              step="100000"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              // Long numbers are hard to read in the box: say it the Nepali way too
              hint={
                s.price > 0
                  ? `${formatPrice(s.price)} (${formatCompactPrice(s.price)})`
                  : "For example 95,00,000"
              }
            />
            {startPrice && price !== startPrice && (
              <button
                type="button"
                onClick={() => setPrice(startPrice)}
                className="link h-11 text-sm"
              >
                Use the asking price
              </button>
            )}
          </div>

          <Slider
            id={`${id}-down`}
            label="Down payment"
            valueText={
              s.price > 0
                ? `${s.downPaymentPct}%, ${formatPrice(s.downPayment)}`
                : `${s.downPaymentPct}%`
            }
            hint="Banks lend only part of the price. You pay the rest yourself."
            {...DOWN_PAYMENT_STEPS}
            value={downPaymentPct}
            onChange={(e) => setDownPaymentPct(Number(e.target.value))}
          />

          <div className="grid grid-cols-[8.5rem_1fr] items-end gap-x-4">
            <Input
              id={`${id}-rate`}
              label="Interest rate (%)"
              type="number"
              inputMode="decimal"
              min="0"
              max={MORTGAGE.MAX_RATE}
              step="0.05"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              aria-invalid={rateInvalid || undefined}
            />
            <input
              type="range"
              {...RATE_RANGE}
              value={Number.isFinite(rateNumber) ? rateNumber : MORTGAGE.DEFAULT_RATE}
              onChange={(e) => setRate(e.target.value)}
              aria-label="Interest rate slider"
              className="h-11 w-full cursor-pointer accent-primary"
            />
            <p className="col-span-2 mt-2 text-sm text-muted">
              The rate for one year. Ask your bank for its current home loan rate.
            </p>
          </div>

          <Slider
            id={`${id}-years`}
            label="Loan length"
            valueText={`${s.years} ${s.years === 1 ? "year" : "years"}`}
            {...YEAR_RANGE}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
          />
        </div>

        {s.loan > 0 ? (
          <Result summary={s} />
        ) : (
          // The same lines as the result, so that nothing moves when the first price is typed
          <div className={RESULT}>
            <p className="text-muted">Monthly payment (EMI)</p>
            <p className="mt-1 flex h-10 items-center text-lg font-medium text-balance">
              {s.price > 0 ? "Nothing to borrow" : "Enter a home price"}
            </p>
            <div className="mt-6 h-2 rounded-sm bg-border" />
            <dl className="mt-4 divide-y divide-border text-muted">
              {["Loan you repay", "Interest", "Total paid to the bank"].map((label) => (
                <div key={label} className="flex items-baseline justify-between gap-4 py-2">
                  <dt>{label}</dt>
                  <dd>
                    <span aria-hidden="true">–</span>
                    <span className="sr-only">Not known yet</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      <p className="mt-6 flex gap-2 border-t border-border pt-4 text-sm text-muted">
        <Icon name="info" className="mt-0.5 h-4 w-4" />
        This is an estimate, not a loan offer. Your bank's rate, fees and lending limit decide the
        real amount.
      </p>
    </section>
  );
}

function Result({ summary: s }) {
  const loanShare = s.totalPaid > 0 ? (s.loan / s.totalPaid) * 100 : 100;
  // Loan vs interest in the bar: the two chart colours (styles/index.css)
  const parts = [
    { key: "loan", label: "Loan you repay", value: s.loan, color: "bg-chart-1", share: loanShare },
    {
      key: "interest",
      label: "Interest",
      value: s.totalInterest,
      color: "bg-chart-2",
      share: 100 - loanShare,
    },
  ].filter((part) => part.value > 0.5);

  return (
    <div className={RESULT}>
      <p className="text-muted">Monthly payment (EMI)</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums" data-testid="emi" aria-live="polite">
        {formatPrice(s.emi)}
        <span className="text-base font-normal text-muted"> / month</span>
      </p>

      {/* Where the money goes: loan and interest, with a small gap between them */}
      <div className="mt-6 flex h-2 w-full gap-0.5" aria-hidden="true">
        {parts.map((part) => (
          <div
            key={part.key}
            className={`h-full rounded-sm ${part.color}`}
            style={{ width: `${part.share}%` }}
          />
        ))}
      </div>
      <dl className="mt-4 divide-y divide-border">
        {parts.map((part) => (
          <div key={part.key} className="flex items-baseline justify-between gap-4 py-2">
            <dt className="flex items-baseline gap-2">
              <span className={`h-2.5 w-2.5 rounded-sm ${part.color}`} />
              <span>
                {part.label} <span className="text-sm text-muted">({Math.round(part.share)}%)</span>
              </span>
            </dt>
            <dd className="font-medium whitespace-nowrap tabular-nums">
              {formatPrice(part.value)}
            </dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 py-2">
          <dt>Total paid to the bank</dt>
          <dd className="font-semibold whitespace-nowrap tabular-nums">
            {formatPrice(s.totalPaid)}
          </dd>
        </div>
      </dl>

      <YearByYear summary={s} />
    </div>
  );
}

const YEAR_COLUMNS = [
  { label: "Year", cell: (row) => row.year, main: true },
  { label: "Loan repaid", cell: (row) => formatCompactPrice(row.principalPaid), align: "right" },
  { label: "Interest", cell: (row) => formatCompactPrice(row.interestPaid), align: "right" },
  {
    label: "Still owed",
    cell: (row) => (row.balance < 0.5 ? "Paid off" : formatCompactPrice(row.balance)),
    align: "right",
  },
];

function YearByYear({ summary: s }) {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)} className="group mt-2">
      <summary className="link inline-flex h-11 cursor-pointer list-none items-center gap-1">
        Payments year by year
        <Icon name="chevronDown" className="h-5 w-5 transition-transform group-open:rotate-180" />
      </summary>
      {/* Only built when opened: up to 30 rows */}
      {open && (
        <div className="max-h-80 overflow-y-auto rounded-md border border-border bg-surface">
          <Table
            caption="Loan repaid, interest and what is still owed, for each year"
            columns={YEAR_COLUMNS}
            rows={yearlySchedule(s.loan, s.ratePct, s.years)}
            rowKey={(row) => row.year}
            keepColumns
          />
        </div>
      )}
    </details>
  );
}
