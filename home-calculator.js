// 24/7 UK Mortgage Calculator — homepage repayment calculator
//
// Reads the four inputs, asks MortgageCalc (calc-mortgage.js) for the answer
// and shows it. Nothing typed here is stored, sent or added to a link.
(function () {
  'use strict';

  const { repaymentSummary } = window.MortgageCalc;
  const UI = window.CalcUI;
  const $ = (id) => document.getElementById(id);

  const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });
  const gbpDecimal = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });

  // A blank deposit means no deposit. The other three have no sensible
  // default, so a blank one is reported instead of guessed.
  const fields = {
    price: { id: 'principal', currency: true, opts: { label: 'Property value', min: 1, minLabel: '£1', max: 10000000, maxLabel: '£10,000,000' } },
    deposit: { id: 'deposit', currency: true, opts: { label: 'Deposit', min: 0, minLabel: '£0', allowBlank: true, blankValue: 0 } },
    annualRate: { id: 'rate', opts: { label: 'Interest rate', min: 0, minLabel: '0%', max: 20, maxLabel: '20%' } },
    years: { id: 'term', opts: { label: 'Term', min: 1, minLabel: '1 year', max: 40, maxLabel: '40 years' } },
  };

  const note = $('calculator-note');
  const status = $('calculator-status');
  let statusTimer;

  function show(monthly, repaid, interest, ltv, message) {
    $('monthly-payment').textContent = monthly;
    $('total-repaid').textContent = repaid;
    $('total-interest').textContent = interest;
    $('ltv').textContent = ltv;
    note.textContent = message;
    note.hidden = !message;
  }

  function calculate() {
    const values = {};
    Object.keys(fields).forEach((key) => {
      values[key] = UI.readNumber($(fields[key].id), fields[key].opts);
    });

    if (Object.values(values).some(Number.isNaN)) {
      show('—', '—', '—', '—', 'Check the highlighted details to see your results.');
      return;
    }

    const r = repaymentSummary(values);
    show(
      gbpDecimal.format(r.monthlyPayment),
      gbp.format(r.totalRepaid),
      gbp.format(r.totalInterest),
      `${r.ltv.toFixed(0)}%`,
      r.loan === 0 ? 'Your deposit covers the full property value, so there is nothing to borrow.' : ''
    );
  }

  // Results change on every keystroke, so screen readers are told once the
  // person pauses rather than after each digit.
  function update() {
    calculate();
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      status.textContent = note.hidden
        ? `Monthly repayment ${$('monthly-payment').textContent}`
        : note.textContent;
    }, 900);
  }

  Object.keys(fields).forEach((key) => {
    const { id, currency } = fields[key];
    const input = $(id);
    const range = $(`${id}-range`);

    input.addEventListener('input', () => {
      const n = UI.parseNumber(input.value);
      if (!Number.isNaN(n)) range.value = n; // the browser keeps this within the slider's limits
      update();
    });
    range.addEventListener('input', () => {
      input.value = currency ? UI.formatWithCommas(Number(range.value)) : range.value;
      update();
    });
    if (currency) UI.formatOnBlur(input);
    input.addEventListener('blur', calculate);
  });

  calculate();
})();
