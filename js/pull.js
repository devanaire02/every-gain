/* ---------- Newer figures ----------
   Each December, after review, next year's figures are published in the shared figures repository
   (limits.json: brackets, deductions, gain thresholds, giving; figures.json: the annual gift exclusion;
   strategy-limits.json: small business stock caps and Opportunity Zone step-ups).
   On opening, the page reads them. A year there replaces the built-in one only if it was checked at least as
   recently, and a new year joins the year switch. The last good copy is kept in the browser, so the page still
   opens with it if the files can't be reached. Anything that fails the checks is ignored. */
var FIG_KEYS = { limits: 'aai_cg_limits_v1', gift: 'aai_cg_gift_v1', strat: 'aai_cg_strat_v1' };
var FIG_URLS = {
  limits: ['https://devanaire02.github.io/figures/limits.json', 'https://raw.githubusercontent.com/devanaire02/figures/main/limits.json'],
  gift: ['https://devanaire02.github.io/figures/figures.json', 'https://raw.githubusercontent.com/devanaire02/figures/main/figures.json'],
  strat: ['https://devanaire02.github.io/figures/strategy-limits.json', 'https://raw.githubusercontent.com/devanaire02/figures/main/strategy-limits.json']
};
var FIG_READ = ['source', 'lastVerified', 'docs', 'MFJ', 'S', 'giving']; // the parts of limits.json this page uses
function figLatest() { return Math.max.apply(null, Object.keys(FIG).map(Number)); }
function figPick(ref, v) { // keep only the fields the page has, so extra published fields don't ride along
  if (ref && typeof ref === 'object' && !Array.isArray(ref)) { var o = {}; Object.keys(ref).forEach(function (k) { o[k] = figPick(ref[k], v[k]); }); return o; }
  return v;
}
function figFits(ref, v) {
  if (typeof ref === 'number') return typeof v === 'number' && isFinite(v) && v >= 0 && v < 1e9;
  if (typeof ref === 'string') return typeof v === 'string' && /^[\w .-]{1,24}$/.test(v);
  if (Array.isArray(ref)) return Array.isArray(v) && v.length === ref.length && v.every(function (x, i) { return figFits(ref[i], x); });
  if (ref && typeof ref === 'object') return !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(ref).every(function (k) { return figFits(ref[k], v[k]); });
  return false;
}
function figShape(y) { var r = JSON.parse(JSON.stringify(FIG[y] || FIG[figLatest()])); delete r.source; delete r.lastVerified; delete r.gift; return r; }
function figYearOK(y, v) {
  if (!v || typeof v !== 'object' || typeof v.source !== 'string' || v.source.length > 600 || /[<>]/.test(v.source)) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.lastVerified || '')) return false;
  return figFits(figShape(y), v);
}
function figMerge(f) {
  var changed = false;
  if (!f || typeof f !== 'object' || !f.years || typeof f.years !== 'object') return false;
  Object.keys(f.years).forEach(function (k) {
    var y = +k, v = f.years[k];
    if (!/^\d{4}$/.test(k) || y < 2020 || y > 2100 || !figYearOK(y, v)) return;
    var cur = FIG[y], shape = figShape(y), next = figPick(shape, v);
    next.source = v.source; next.lastVerified = v.lastVerified;
    next.gift = cur ? cur.gift : JSON.parse(JSON.stringify(FIG[figLatest()].gift));
    if (cur && v.lastVerified < cur.lastVerified) return;
    if (cur && JSON.stringify(next) === JSON.stringify(cur)) return;
    FIG[y] = next; if (!CG[y]) CG[y] = CG[Math.max.apply(null, Object.keys(CG).map(Number))]; changed = true;
  });
  return changed;
}
function giftMerge(f) {
  var changed = false;
  if (!f || typeof f !== 'object' || !f.years) return false;
  Object.keys(f.years).forEach(function (k) {
    var v = f.years[k], a = v && v.annualExclusion;
    if (!FIG[k] || typeof a !== 'number' || !isFinite(a) || a <= 0 || a > 1e6 || FIG[k].gift.annual === a) return;
    FIG[k].gift.annual = a; changed = true;
  });
  return changed;
}
function cgMerge(f) { // strategy-limits.json: small business stock caps, Opportunity Zone step-ups
  var changed = false;
  if (!f || typeof f !== 'object' || !f.years || typeof f.years !== 'object') return false;
  Object.keys(f.years).forEach(function (k) {
    var y = +k, v = f.years[k], cur = CG[y], ref = CG[y] || CG[Math.max.apply(null, Object.keys(CG).map(Number))];
    var shape = { qsbs: ref.qsbs, oz: ref.oz };
    if (!/^\d{4}$/.test(k) || y < 2020 || y > 2100 || !v || typeof v !== 'object') return;
    if (typeof v.source !== 'string' || v.source.length > 600 || /[<>]/.test(v.source) || !/^\d{4}-\d{2}-\d{2}$/.test(v.lastVerified || '')) return;
    if (!figFits(shape, v) || (cur && v.lastVerified < cur.lastVerified)) return;
    var next = figPick(shape, v); next.source = v.source; next.lastVerified = v.lastVerified;
    if (cur && JSON.stringify(next) === JSON.stringify(cur)) return;
    CG[y] = next; changed = true;
  });
  return changed;
}
function figYear(now) {
  var ys = Object.keys(FIG).map(Number).sort(function (a, b) { return a - b; }), y = (now || new Date()).getFullYear();
  return ys.filter(function (x) { return x <= y; }).pop() || ys[0];
}
function figStore() { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { return null; } }
(function () { var s = figStore(); if (!s) return;
  try { figMerge(JSON.parse(s.getItem(FIG_KEYS.limits) || 'null')); } catch (e) {}
  try { giftMerge(JSON.parse(s.getItem(FIG_KEYS.gift) || 'null')); } catch (e) {}
  try { cgMerge(JSON.parse(s.getItem(FIG_KEYS.strat) || 'null')); } catch (e) {} })();
async function figPull(fetchFn) {
  var get = fetchFn || (typeof fetch !== 'undefined' ? fetch : null), changed = false;
  if (!get) return false;
  for (var which of ['limits', 'gift', 'strat']) {
    for (var u of FIG_URLS[which]) {
      try {
        var r = await get(u, { cache: 'no-cache' }); if (!r || !r.ok) continue;
        var t = await r.text(), f = JSON.parse(t); if (!f || !f.years) continue;
        var s = figStore(); if (s) try { s.setItem(FIG_KEYS[which], t); } catch (e) {}
        changed = (which === 'limits' ? figMerge(f) : which === 'gift' ? giftMerge(f) : cgMerge(f)) || changed; break;
      } catch (e) {}
    }
  }
  return changed;
}
