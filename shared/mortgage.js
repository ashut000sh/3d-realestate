// Home loan maths for the mortgage calculator (EMI = equated monthly instalment,
// what banks in Nepal quote). Pure functions, rupees in and out, nothing rounded:
// round only when showing a number.
//
//   monthlyPayment(7000000, 9, 20)  -> about 62,981 (Rs. 70 lakh at 9% for 20 years)
//   loanSummary({ price: 10000000, downPaymentPct: 30, ratePct: 9, years: 20 })
//     -> { downPayment: 3000000, loan: 7000000, emi: 62981.., totalInterest: .., totalPaid: .. }
import { MORTGAGE } from "./constants.js";

// EMI for a loan of `principal` at `annualRatePct` % a year, paid monthly over `years`.
// The rate is a yearly percentage (9 means 9%), compounded monthly, like Nepali bank quotes.
export function monthlyPayment(principal, annualRatePct, years) {
  const months = Math.round(years * 12);
  if (!(principal > 0) || !(months > 0)) return 0;
  const r = annualRatePct / 12 / 100;
  if (r <= 0) return principal / months; // interest-free: just split it
  const grow = (1 + r) ** months;
  return (principal * r * grow) / (grow - 1);
}

// Everything the calculator shows. Out-of-range input is clamped, never an error,
// so a half-typed number in a box can't break the page.
export function loanSummary({ price, downPaymentPct, ratePct, years }) {
  const safePrice = Math.max(0, Number(price) || 0);
  const pct = clamp(Number(downPaymentPct) || 0, 0, 100);
  const rate = clamp(Number(ratePct) || 0, 0, MORTGAGE.MAX_RATE);
  const term = clamp(Math.round(Number(years) || 0), 1, MORTGAGE.MAX_YEARS);

  const downPayment = (safePrice * pct) / 100;
  const loan = safePrice - downPayment;
  const emi = monthlyPayment(loan, rate, term);
  const totalPaid = emi * term * 12;
  return {
    price: safePrice,
    downPaymentPct: pct,
    ratePct: rate,
    years: term,
    downPayment,
    loan,
    emi,
    totalPaid, // loan repayments only (not the down payment)
    totalInterest: totalPaid - loan,
  };
}

// Year-by-year: how much of that year's payments went to the loan and to interest,
// and what is still owed at the end of it. Same inputs as monthlyPayment.
export function yearlySchedule(principal, annualRatePct, years) {
  const emi = monthlyPayment(principal, annualRatePct, years);
  const r = Math.max(0, annualRatePct) / 12 / 100;
  const rows = [];
  let balance = principal;
  for (let year = 1; year <= Math.round(years) && emi > 0; year++) {
    let principalPaid = 0;
    let interestPaid = 0;
    for (let m = 0; m < 12; m++) {
      const interest = balance * r;
      const toLoan = Math.min(emi - interest, balance);
      interestPaid += interest;
      principalPaid += toLoan;
      balance -= toLoan;
    }
    rows.push({ year, principalPaid, interestPaid, balance: Math.max(0, balance) });
  }
  return rows;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
