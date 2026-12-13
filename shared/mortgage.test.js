// Unit tests for shared/mortgage.js. Run: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { loanSummary, monthlyPayment, yearlySchedule } from "./mortgage.js";

const near = (actual, expected, tolerance = 1) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not about ${expected}`);

test("EMI matches the standard formula (bank calculators give the same)", () => {
  near(monthlyPayment(7000000, 9, 20), 62981); // Rs. 70 lakh, 9%, 20 years
  near(monthlyPayment(1000000, 12, 1), 88849); // Rs. 10 lakh, 12%, 1 year
  near(monthlyPayment(5000000, 10.5, 15), 55270);
});

test("zero interest just splits the loan; nothing to borrow means no EMI", () => {
  assert.equal(monthlyPayment(1200000, 0, 10), 10000);
  assert.equal(monthlyPayment(0, 9, 20), 0);
  assert.equal(monthlyPayment(1000000, 9, 0), 0);
});

test("loanSummary adds up", () => {
  const s = loanSummary({ price: 10000000, downPaymentPct: 30, ratePct: 9, years: 20 });
  assert.equal(s.downPayment, 3000000);
  assert.equal(s.loan, 7000000);
  near(s.emi, 62981);
  near(s.totalPaid, s.emi * 240, 0.001);
  near(s.totalInterest, s.totalPaid - 7000000, 0.001);
  near(s.totalInterest, 8115396, 1);
});

test("half-typed or silly input is clamped, never NaN", () => {
  const s = loanSummary({ price: "", downPaymentPct: 150, ratePct: -2, years: 99 });
  assert.equal(s.price, 0);
  assert.equal(s.downPaymentPct, 100);
  assert.equal(s.ratePct, 0);
  assert.equal(s.years, 30);
  assert.equal(s.emi, 0);
  assert.equal(s.totalInterest, 0);
  const all = loanSummary({ price: 5000000, downPaymentPct: 100, ratePct: 9, years: 20 });
  assert.equal(all.loan, 0);
  assert.equal(all.emi, 0);
  assert.ok(Object.values(loanSummary({})).every(Number.isFinite));
});

test("the yearly schedule pays the loan off exactly and matches the totals", () => {
  const rows = yearlySchedule(7000000, 9, 20);
  assert.equal(rows.length, 20);
  near(rows.at(-1).balance, 0, 0.01);
  near(
    rows.reduce((sum, r) => sum + r.principalPaid, 0),
    7000000,
    0.01,
  );
  const emi = monthlyPayment(7000000, 9, 20);
  near(
    rows.reduce((sum, r) => sum + r.interestPaid, 0),
    emi * 240 - 7000000,
    0.01,
  );
  // Early years are mostly interest, later years mostly loan
  assert.ok(rows[0].interestPaid > rows[0].principalPaid);
  assert.ok(rows.at(-1).principalPaid > rows.at(-1).interestPaid);
  // Balance only goes down
  rows.forEach((r, i) => i && assert.ok(r.balance < rows[i - 1].balance));
});

test("zero-interest schedule", () => {
  const rows = yearlySchedule(1200000, 0, 2);
  assert.deepEqual(
    rows.map((r) => [r.principalPaid, r.interestPaid, r.balance]),
    [
      [600000, 0, 600000],
      [1200000 - 600000, 0, 0],
    ],
  );
});
