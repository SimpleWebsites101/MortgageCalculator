// 24/7 UK Mortgage Calculator — shared repayment mortgage maths
//
// Used by the homepage calculator and the repayment schedule page, so both
// always give the same answer for the same figures. Pure functions only (no
// DOM access), so the same file runs in the browser (as window.MortgageCalc)
// and under Node for the tests.
//
// The formula is the standard amortising-loan formula the schedule page has
// always used. Nothing is rounded here; rounding happens only for display.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MortgageCalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // annualRate is a percentage (4.75 for 4.75%) and years is the full term.
  // A deposit at or above the price means nothing is borrowed, so every
  // result is zero rather than negative.
  function repaymentSummary({ price, deposit, annualRate, years }) {
    const loan = Math.max(price - deposit, 0);
    const monthlyRate = annualRate / 100 / 12;
    const numPayments = years * 12;

    let monthlyPayment;
    if (monthlyRate === 0) {
      monthlyPayment = loan / numPayments;
    } else {
      monthlyPayment = loan * (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
                        (Math.pow(1 + monthlyRate, numPayments) - 1);
    }
    if (!isFinite(monthlyPayment) || loan === 0) monthlyPayment = 0;

    const totalRepaid = monthlyPayment * numPayments;
    // At 0%, floating-point error can leave a tiny negative here (shown as "-£0").
    const totalInterest = Math.max(totalRepaid - loan, 0);
    const ltv = price > 0 ? (loan / price) * 100 : 0;

    return { loan, monthlyRate, monthlyPayment, totalRepaid, totalInterest, ltv };
  }

  return { repaymentSummary };
});
