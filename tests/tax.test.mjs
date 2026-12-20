import test from 'node:test'; import assert from 'node:assert/strict'; import { load } from './load.mjs';
const g = load('js/figures.js', 'js/tax.js');
const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const base = { value: 4e6, basis: 4e5, longTerm: true, other: 300000, fs: 'MFJ', state: 'IL', year: 2026 };

test('Illinois example: $4M position, $400K basis, $300K other income, married, 2026', () => {
  const r = g.saleTax(base);
  near(r.layers.at15, 345900); near(r.layers.at20, 3254100); near(r.fedIncome, 51885 + 650820); near(r.niit, 136800); near(r.state, 178200);
  near(r.total, 1017705); near(r.dropPct, 0.2544, 0.0001); near(r.gain, 3.6e6);
});
test('a position below its basis owes nothing', () => {
  const r = g.saleTax({ ...base, value: 1e5, basis: 2e5 });
  assert.equal(r.total, 0); assert.equal(r.dropPct, 0);
});
test('0% gain room uses the year and filing status', () => {
  assert.equal(g.zeroRoom({ other: 100000, fs: 'MFJ', year: 2026 }), 31100);
  assert.equal(g.zeroRoom({ other: 40000, fs: 'S', year: 2026 }), 49450 - 23900);
  assert.equal(g.zeroRoom({ other: 900000, fs: 'MFJ', year: 2026 }), 0);
});
test('a short-term gain is ordinary income: absorbed by the standard deduction when there is no other income', () => {
  const r = g.saleTax({ value: 110000, basis: 100000, longTerm: false, other: 0, fs: 'S', state: 'none', year: 2026 });
  assert.equal(r.total, 0);
  const r2 = g.saleTax({ value: 200000, basis: 100000, longTerm: false, other: 100000, fs: 'MFJ', state: 'none', year: 2026 });
  near(r2.fedIncome, g.ordinaryTax(200000 - 32200, 'MFJ', 2026) - g.ordinaryTax(100000 - 32200, 'MFJ', 2026));
});
test('2027 thresholds give a different answer for the same sale', () => {
  assert.notEqual(Math.round(g.saleTax(base).total), Math.round(g.saleTax({ ...base, year: 2027 }).total));
});
test('no state tax when the state is none', () => {
  assert.equal(g.saleTax({ ...base, state: 'none' }).state, 0);
});
test('NUA: taking employer stock out beats rolling it to an IRA when the gain is large', () => {
  const r = g.nua({ value: 1e6, basis: 1e5, fs: 'MFJ', other: 200000, year: 2026, state: 'none' });
  assert.ok(r.nuaPath < r.iraPath, JSON.stringify(r));
});
test('QSBS: Illinois and California tax the excluded gain; New York and no-tax states do not', () => {
  const o = s => ({ value: 4e6, basis: 4e5, fs: 'MFJ', other: 3e5, year: 2026, state: s, longTerm: true });
  const il = g.qsbsTax(o('IL'), 3.6e6);
  assert.equal(il.excluded, 839505); assert.equal(il.stateOwed, 178200);
  assert.equal(g.qsbsTax(o('CA'), 3.6e6).stateOwed > 0, true);
  assert.equal(g.qsbsTax(o('NY'), 3.6e6).stateOwed, 0);
  assert.ok(g.qsbsTax(o('NY'), 3.6e6).excluded > il.excluded); // New York's tax is excluded too
  assert.equal(g.qsbsTax(o('none'), 3.6e6).stateOwed, 0);
});
