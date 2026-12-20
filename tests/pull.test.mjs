import test from 'node:test'; import assert from 'node:assert/strict'; import { load } from './load.mjs';
const fresh = () => { const g = load('js/figures.js', 'js/pull.js'); return g; };
const yr = (over = {}) => {
  const g = globalThis, b = JSON.parse(JSON.stringify(g.FIG[2027]));
  delete b.gift; return Object.assign(b, { add: 1, extra: { anything: true } }, over); // limits.json carries more fields than this page reads
};

test('a year checked more recently replaces the built-in one', () => {
  const g = fresh(); const v = yr({ lastVerified: '2026-12-30' }); v.MFJ.cg0 = 111111;
  assert.equal(g.figMerge({ years: { 2027: v } }), true);
  assert.equal(g.FIG[2027].MFJ.cg0, 111111); assert.equal(g.FIG[2027].gift.annual, 20000);
});
test('a year checked earlier is ignored', () => {
  const g = fresh(); const v = yr({ lastVerified: '2026-01-01' }); v.MFJ.cg0 = 1;
  assert.equal(g.figMerge({ years: { 2027: v } }), false); assert.equal(g.FIG[2027].MFJ.cg0, 102100);
});
test('a new year joins, with the latest gift figure until figures.json has one', () => {
  const g = fresh(); assert.equal(g.figMerge({ years: { 2028: yr({ lastVerified: '2027-12-15' }) } }), true);
  assert.ok(g.FIG[2028]); assert.equal(g.FIG[2028].gift.annual, 20000);
});
test('a year missing a field is ignored whole', () => {
  const g = fresh(); const v = yr({ lastVerified: '2026-12-30' }); delete v.MFJ.cg15;
  assert.equal(g.figMerge({ years: { 2027: v } }), false); assert.equal(g.FIG[2027].MFJ.cg15, 633600);
});
test('a source with markup is rejected', () => {
  const g = fresh(); assert.equal(g.figMerge({ years: { 2027: yr({ lastVerified: '2026-12-30', source: '<img onerror=x>' }) } }), false);
});
test('the gift exclusion comes from figures.json', () => {
  const g = fresh(); assert.equal(g.giftMerge({ years: { 2027: { annualExclusion: 21000, lastVerified: '2026-12-30' } } }), true);
  assert.equal(g.FIG[2027].gift.annual, 21000);
  assert.equal(g.giftMerge({ years: { 2027: { annualExclusion: 'lots' } } }), false);
});
test('the page opens on the latest year that has started', () => {
  const g = fresh(); assert.equal(g.figYear(new Date('2026-12-19')), 2026); assert.equal(g.figYear(new Date('2027-01-02')), 2027);
});
test('a failed pull leaves the built-in figures', async () => {
  const g = fresh(); const changed = await g.figPull(async () => { throw new Error('blocked'); });
  assert.equal(changed, false); assert.equal(g.FIG[2026].MFJ.cg0, 98900);
});
const cg = (over = {}) => Object.assign(JSON.parse(JSON.stringify(globalThis.CG[2027])), { extra: 1 }, over);
test('strategy limits checked more recently replace the built-in ones', () => {
  const g = fresh(); const v = cg({ lastVerified: '2026-12-30' }); v.qsbs.cap = 15500000;
  assert.equal(g.cgMerge({ years: { 2027: v } }), true); assert.equal(g.CG[2027].qsbs.cap, 15500000); assert.equal(g.CG[2027].extra, undefined);
});
test('strategy limits checked earlier, missing a field, or with markup are ignored', () => {
  const g = fresh();
  const old = cg({ lastVerified: '2026-01-01' }); old.qsbs.cap = 1;
  const gap = cg({ lastVerified: '2026-12-30' }); delete gap.oz.step5;
  assert.equal(g.cgMerge({ years: { 2027: old } }), false);
  assert.equal(g.cgMerge({ years: { 2027: gap } }), false);
  assert.equal(g.cgMerge({ years: { 2027: cg({ lastVerified: '2026-12-30', source: '<b>' }) } }), false);
  assert.equal(g.CG[2027].qsbs.cap, 15480000); assert.equal(g.CG[2027].oz.step5, 0.10);
});
test('the pull reads strategy-limits.json', async () => {
  const g = fresh(); const seen = [];
  await g.figPull(async u => { seen.push(u); return { ok: false }; });
  assert.ok(seen.some(u => /figures\/strategy-limits\.json$/.test(u)));
});
