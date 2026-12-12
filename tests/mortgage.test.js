// Run with: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { repaymentSummary } = require('../calc-mortgage.js');

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });
const gbpDecimal = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
const shown = (price, deposit, annualRate, years) => {
  const r = repaymentSummary({ price, deposit, annualRate, years });
  return [gbpDecimal.format(r.monthlyPayment), gbp.format(r.totalRepaid), gbp.format(r.totalInterest), `${r.ltv.toFixed(0)}%`];
};
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('default figures', () => {
  assert.deepEqual(shown(250000, 50000, 4.75, 25), ['£1,140.23', '£342,070', '£142,070', '80%']);
});

test('£200,000 property, no deposit, 5% over 25 years', () => {
  assert.deepEqual(shown(200000, 0, 5, 25), ['£1,169.18', '£350,754', '£150,754', '100%']);
});

test('formula matches a month-by-month payoff', () => {
  const r = repaymentSummary({ price: 250000, deposit: 50000, annualRate: 4.75, years: 25 });
  let balance = r.loan;
  for (let m = 0; m < 300; m++) balance += balance * r.monthlyRate - r.monthlyPayment;
  assert.ok(Math.abs(balance) < 0.01, `left over: ${balance}`);
});

test('0% interest is the loan split evenly', () => {
  assert.deepEqual(shown(250000, 50000, 0, 25), ['£666.67', '£200,000', '£0', '80%']);
});

test('0% interest never shows as a negative', () => {
  for (let years = 1; years <= 40; years++) {
    for (let price = 1000; price <= 500000; price += 1000) {
      assert.equal(shown(price, 0, 0, years)[2], '£0', `${price} over ${years} years`);
    }
  }
});

test('deposit equal to or above the price gives zeros, never negatives', () => {
  for (const deposit of [250000, 400000]) {
    assert.deepEqual(shown(250000, deposit, 4.75, 25), ['£0.00', '£0', '£0', '0%']);
  }
});

test('homepage shows the default results before JavaScript runs', () => {
  const html = read('index.html');
  const [monthly, repaid, interest, ltv] = shown(250000, 50000, 4.75, 25);
  for (const [id, value] of [['monthly-payment', monthly], ['total-repaid', repaid], ['total-interest', interest], ['ltv', ltv]]) {
    assert.ok(html.includes(`id="${id}">${value}<`), `${id} should be ${value}`);
  }
});

test('homepage example table matches the calculator', () => {
  const table = read('index.html').match(/<table[^>]*id="loan-examples">([\s\S]*?)<\/table>/)[1];
  const rows = [...table.matchAll(/<td>(.*?)<\/td>\s*<td>(.*?)<\/td>\s*<td>(.*?)<\/td>/g)].map((m) => m.slice(1));
  const expected = [150000, 200000, 250000, 300000].map((loan) => {
    const [monthly, , interest] = shown(loan, 0, 4.75, 25);
    return [gbp.format(loan), monthly, interest];
  });
  assert.deepEqual(rows, expected);
});

test('homepage worked examples match the calculator', () => {
  const html = read('index.html');
  const base = repaymentSummary({ price: 250000, deposit: 50000, annualRate: 4.75, years: 25 });
  const compare = (changes) => {
    const r = repaymentSummary({ price: 250000, deposit: 50000, annualRate: 4.75, years: 25, ...changes });
    return { monthly: r.monthlyPayment, saving: base.monthlyPayment - r.monthlyPayment, interest: Math.abs(r.totalInterest - base.totalInterest) };
  };
  const about = (n) => `about ${gbp.format(Math.round(n / 100) * 100)}`;
  const rate = compare({ annualRate: 5.75 });
  const term = compare({ years: 30 });
  const deposit = compare({ deposit: 60000 });
  assert.ok(html.includes(`rises to ${gbpDecimal.format(rate.monthly)} and you pay ${about(rate.interest)}`));
  assert.ok(html.includes(`falls to ${gbpDecimal.format(term.monthly)}, but you pay ${about(term.interest)}`));
  assert.ok(html.includes(`by ${gbpDecimal.format(deposit.saving)} and saves ${about(deposit.interest)}`));
});
