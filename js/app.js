/* The page: shared state, the panel, tabs, the year switch, the drawer and Present.
   Each tab file calls registerTab({id, label, beats:[captions], draw(el, s, shown)}). `shown` is how many of the
   tab's beats are on screen: all of them, except while presenting. */
var state = { tab: 'decision', year: 2026, fs: 'MFJ', value: 4e6, basis: 4e5, longTerm: true, other: 300000,
              stateCode: 'IL', vol: 0.35, beat: 0, present: false };
var TABS = [];
var PRESENT_ORDER = ['decision', 'endings', 'stock'];
var REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function registerTab(t) { TABS.push(t); }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
function num(s) { var n = parseFloat(String(s == null ? '' : s).replace(/[^0-9.]/g, '')); return isFinite(n) ? n : 0; }
function money(v) { v = +v || 0; return (v < 0 ? '−' : '') + '$' + Math.round(Math.abs(v)).toLocaleString('en-US'); }
function short(v) {
  v = +v || 0; var a = Math.abs(v), s = v < 0 ? '−' : '';
  if (a >= 1e6) return s + '$' + (Math.round(a / 1e4) / 100).toFixed(2) + 'M';
  if (a >= 1e3) return s + '$' + Math.round(a / 1e3) + 'K';
  return s + '$' + Math.round(a);
}
function pct(v) { return Math.round((+v || 0) * 100) + '%'; }
function fmtDate(d) { var p = d.split('-'); return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0]; }
function stateName() { return (LAW.state[state.stateCode] || LAW.state.none).name.replace(' (top rate)', ''); }
function sale(over) {
  var o = { value: state.value, basis: state.basis, longTerm: state.longTerm, other: state.other, fs: state.fs, state: state.stateCode, year: state.year };
  for (var k in over || {}) o[k] = over[k];
  return saleTax(o);
}
function el(tag, attrs, parent, text) {
  var svg = /^(svg|g|rect|line|path|text|circle|polyline|polygon|defs|pattern|ellipse|tspan|clipPath)$/.test(tag);
  var e = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
/* ---------- tabs ---------- */
function tabById(id) { for (var i = 0; i < TABS.length; i++) if (TABS[i].id === id) return TABS[i]; return TABS[0]; }
function go(id) {
  state.tab = tabById(id).id;
  $$('#tabs button').forEach(function (b) { b.setAttribute('aria-current', b.dataset.tab === state.tab); });
  $$('.tab').forEach(function (s) { s.classList.toggle('on', s.id === 'tab-' + state.tab); });
  render();
}
function shownFor(t) {
  if (!state.present) return Infinity;
  var b = presentBeats(), cur = b[state.beat];
  if (!cur || cur.tab !== t.id) return Infinity;
  return cur.i + 1;
}
function render() {
  renderPanel();
  var t = tabById(state.tab), sec = $('#tab-' + t.id);
  if (sec && t.draw) t.draw(sec, state, shownFor(t));
  var f = FIG[state.year];
  $('#foot-src').textContent = 'Figures for ' + state.year + ': IRS Rev. Proc. ' + ((f.docs && f.docs.rp) || '') + '; IRC §1(h), §1411; Illinois 35 ILCS 5/201 · checked ' + fmtDate(f.lastVerified);
}
function renderPanel() {
  var r = sale();
  $('#out-tax').textContent = short(r.total);
  var keep = Math.max(0, state.value - r.total);
  $('#out-split').innerHTML = state.value > 0 ? '<i style="flex:' + keep + ';background:var(--goldO)"></i><i style="flex:' + r.fed + ';background:var(--cuOL)"></i><i style="flex:' + r.state + ';background:var(--ivory)"></i>' : '';
  var sn = stateName();
  $('#out-taxsub').innerHTML = r.total ? short(r.fed) + ' federal' + (r.state ? ', ' + short(r.state) + ' ' + sn : '') +
    '<small>' + (state.longTerm ? 'Long-term gain rates' : 'Ordinary income rates (held a year or less)') + ', the 3.8% net investment income tax' +
    (r.state ? ' and ' + sn + ' ' + (LAW.state[state.stateCode].rate * 100).toFixed(2).replace(/0$/, '') + '%' : '') + ', stacked on your other income.</small>'
    : (r.gain > 0 ? 'No tax to sell.<small>The whole gain falls in the 0% band for long-term gains, given your other income.</small>' : 'No tax to sell.<small>The position is worth no more than you paid for it.</small>');
  $('#out-drop').textContent = r.total ? pct(r.dropPct) : '—';
  $('#out-dropsub').textContent = r.total ? 'A single stock can fall that far in a bad quarter. The tax is certain; the drop is not. Each ending trades one for the other differently.'
    : (r.gain > 0 ? 'This gain sells free of tax this year; the 0% band resets each January.' : 'With no gain, selling costs no tax; a loss can offset other gains.');
}
function buildYears() {
  var box = $('#years'); box.innerHTML = '';
  Object.keys(FIG).map(Number).sort().forEach(function (y) {
    var b = el('button', { 'data-year': y, 'aria-pressed': y === state.year }, box, String(y));
    b.onclick = function () { state.year = y; $$('#years button').forEach(function (x) { x.setAttribute('aria-pressed', +x.dataset.year === y); }); render(); };
  });
}
function readInputs() {
  state.value = num($('#in-value').value); state.basis = num($('#in-basis').value); state.other = num($('#in-other').value);
  state.stateCode = $('#in-state').value; state.longTerm = $('#in-held').checked;
}
/* ---------- drawer ---------- */
var drawerOpenedAt = 0;
function openDrawer(html) {
  $('#drawer-body').innerHTML = html; var d = $('#drawer'); d.hidden = false;
  drawerOpenedAt = Date.now(); requestAnimationFrame(function () { d.classList.add('open'); });
}
function closeDrawer() {
  var d = $('#drawer'); if (d.hidden) return; d.classList.remove('open');
  setTimeout(function () { if (!d.classList.contains('open')) d.hidden = true; }, REDUCED ? 0 : 450);
}
function sourcesHTML() {
  var rows = [
    ['Tax brackets, standard deduction, 0%/15%/20% gain thresholds', 'IRS Rev. Proc. 2025-32 (2026) and Rev. Proc. 2026-35 (2027); IRC §1(h)'],
    ['3.8% net investment income tax', 'IRC §1411; thresholds set in law, not indexed'],
    ['Illinois income tax, 4.95%', '35 ILCS 5/201(b); retirement income: 35 ILCS 5/203(a)(2)(F)'],
    ['Wash sales', 'IRC §1091; Rev. Rul. 2008-5 (IRA purchases)'],
    ['Capital losses: $3,000 a year, carried forward', 'IRC §1211(b), §1212(b)'],
    ['Constructive sales and straddles (collars, prepaid forwards)', 'IRC §1259, §1092'],
    ['Step-up in basis at death', 'IRC §1014'],
    ['Net unrealized appreciation', 'IRC §402(e)(4); Treas. Reg. §1.402(a)-1(b); §1.1411-8'],
    ['Installment sales', 'IRC §453, §453A'],
    ['Exchange funds', 'IRC §721(b), §351(e); Treas. Reg. §1.351-1(c); seven years: IRC §704(c)(1)(B), §737'],
    ['Qualified small business stock', 'IRC §1202 as amended by P.L. 119-21 §70431; 2027 cap: Rev. Proc. 2026-35 §3.42; Illinois add-back: 35 ILCS 5/203(a)(2)(D-26), IDOR Informational Bulletin FY 2027-01'],
    ['Opportunity Zones', 'IRC §1400Z-2 as amended by P.L. 119-21 §70421; zones from 2027: IRS Notice 2026-67'],
    ['Charitable giving: 0.5% floor, 35% cap, non-itemizer deduction', 'IRC §170 as amended by P.L. 119-21'],
    ['Insider sales', 'SEC Rule 10b5-1 (17 CFR 240.10b5-1); Rule 144 (17 CFR 230.144)'],
    ['How often single stocks collapse', 'J.P. Morgan, "The Agony & the Ecstasy" (2021): 44% of Russell 3000 companies, 1980–2020, fell 70% from peak and did not recover'],
    ['Few stocks drive the market', 'Bessembinder, "Do Stocks Outperform Treasury Bills?", Journal of Financial Economics (2018)']
  ];
  return '<div class="eyebrow">Sources</div><h3>Where the figures come from</h3>' +
    '<p class="src">Yearly figures: ' + Object.keys(FIG).map(function (y) { return y + ' checked ' + fmtDate(FIG[y].lastVerified); }).join(' · ') +
    '. They update themselves when next year\'s figures are published each December.</p><ul>' +
    rows.map(function (r) { return '<li><b>' + r[0] + '.</b> <span class="src">' + r[1] + '</span></li>'; }).join('') +
    '</ul><p class="src" style="margin-top:1.2rem">Law and sources checked Dec 19, 2026. Tax figures are estimates: a real return has more in it. Your advisor team, CPA and estate attorney apply them to you.</p>';
}
/* ---------- Present ---------- */
var lock = false;
function presentBeats() {
  var out = [];
  PRESENT_ORDER.forEach(function (id) { var t = tabById(id); if (t.id !== id) return; (t.beats || []).forEach(function (c, i) { out.push({ tab: id, i: i, caption: c }); }); });
  return out;
}
function showBeat() {
  var b = presentBeats(), cur = b[state.beat]; if (!cur) return;
  if (state.tab !== cur.tab) go(cur.tab); else render();
  $('#cap-step').textContent = (state.beat + 1) + ' / ' + b.length; $('#cap-text').textContent = cur.caption;
  lock = true; setTimeout(function () { lock = false; }, REDUCED ? 0 : 700);
}
function present(on) {
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // so Space steps, not presses the button
  state.present = !!on; document.body.classList.toggle('presenting', state.present); $('#capbar').hidden = !state.present;
  if (state.present) { closeDrawer(); state.beat = 0; showBeat(); } else render();
}
function step(d) {
  if (lock) return; var n = presentBeats().length, nb = Math.max(0, Math.min(n - 1, state.beat + d));
  if (nb === state.beat) return; state.beat = nb; showBeat();
}
function fullView() { // jump to the last beat of the current tab
  var b = presentBeats(), cur = b[state.beat]; if (!cur) return;
  for (var i = b.length - 1; i >= 0; i--) if (b[i].tab === cur.tab) { state.beat = i; break; }
  lock = false; showBeat();
}
/* ---------- print: draw every tab, stacked, fully revealed ---------- */
function prepPrint() {
  if (state.present) present(false);
  closeDrawer(); document.body.classList.add('printing');
  TABS.forEach(function (t) { var sec = $('#tab-' + t.id); if (sec && t.draw) t.draw(sec, state, Infinity); });
}
function endPrint() { document.body.classList.remove('printing'); render(); }
/* ---------- start ---------- */
function drawSeal() { // the A.A.I. mark: three rings of fine line
  var svg = $('#seal'); if (!svg) return;
  svg.innerHTML = [[46, 12], [36, 12], [26, 12]].map(function (rn, q) {
    var d = ''; for (var k = 0; k <= 720; k++) { var a = k / 720 * Math.PI * 2, z = rn[0] + 5 * Math.cos(rn[1] * a + q * Math.PI); d += (k ? 'L' : 'M') + (z * Math.cos(a)).toFixed(1) + ' ' + (z * Math.sin(a)).toFixed(1); }
    return '<path d="' + d + '"/>';
  }).join('');
}
function goHome() { // the A.A.I. logo and name: back to this tool's start; the inputs stay as they are
  if (state.present) present(false);
  closeDrawer(); go(TABS[0].id); scrollTo(0, 0);
}
function boot() {
  drawSeal();
  $('#home').addEventListener('click', goHome);
  state.year = figYear();
  var nav = $('#tabs'), page = $('#page');
  TABS.forEach(function (t) {
    var b = el('button', { 'data-tab': t.id }, nav, t.label); b.onclick = function () { if (!state.present) go(t.id); };
    el('section', { class: 'tab', id: 'tab-' + t.id }, page);
  });
  buildYears();
  $$('#filing button').forEach(function (b) {
    b.setAttribute('aria-pressed', b.dataset.fs === state.fs);
    b.onclick = function () { state.fs = b.dataset.fs; $$('#filing button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); render(); };
  });
  ['#in-value', '#in-basis', '#in-other', '#in-state', '#in-held'].forEach(function (s) {
    $(s).addEventListener('input', function () { readInputs(); render(); }); $(s).addEventListener('change', function () { readInputs(); render(); });
  });
  ['#in-value', '#in-basis', '#in-other'].forEach(function (s) { $(s).addEventListener('blur', function () { var v = num(this.value); this.value = v ? v.toLocaleString('en-US') : '0'; }); });
  $('#btn-sources').onclick = function (e) { e.stopPropagation(); openDrawer(sourcesHTML()); };
  $('#btn-present').onclick = function () { present(!state.present); };
  $('#drawer-x').onclick = closeDrawer;
  $('#cap-full').onclick = fullView; $('#cap-exit').onclick = function () { present(false); };
  document.addEventListener('click', function (e) { // a click outside the drawer closes it
    if (Date.now() - drawerOpenedAt < 50) return;
    if (!$('#drawer').hidden && !e.target.closest('#drawer') && !e.target.closest('[data-drawer]')) closeDrawer();
  });
  document.addEventListener('keydown', function (e) {
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === 'Escape') { if (!$('#drawer').hidden) closeDrawer(); else if (state.present) present(false); return; }
    if (!state.present) return;
    if (['ArrowRight', ' ', 'PageDown'].indexOf(e.key) >= 0) { e.preventDefault(); step(1); }
    else if (['ArrowLeft', 'PageUp'].indexOf(e.key) >= 0) { e.preventDefault(); step(-1); }
    else if (e.key === 'f' || e.key === 'F') fullView();
  });
  window.addEventListener('beforeprint', prepPrint); window.addEventListener('afterprint', endPrint);
  var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(render, 120); });
  readInputs(); go(state.tab);
  figPull().then(function (changed) { if (changed) { if (!FIG[state.year]) state.year = figYear(); buildYears(); render(); } });
}
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', function () {
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(boot);
});

/* ── Big numbers fit their panel ──
   A big figure that would run past its panel (or the window) is set just small enough to fit; figures that fit keep
   their full size. Rechecked whenever the page changes, the window is resized, the fonts load or a move settles. */
const FIT_SEL = '.big, .card .hn';
function fitBigNumbers() {
  for (const el of document.querySelectorAll(FIT_SEL)) {
    el.style.fontSize = '';
    const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect();
    if (!b.width || !el.getClientRects().length) continue;
    let room = innerWidth - b.left - 2;
    for (let a = el, i = 0; a && a !== document.body && i < 5; a = a.parentElement, i++) {
      const cs = getComputedStyle(a); if (cs.display.startsWith('inline') || cs.display === 'contents') continue;
      const ab = a.getBoundingClientRect(); room = Math.min(room, ab.right - parseFloat(cs.paddingRight) - b.left);
    }
    if (room > 0 && b.width > room + 0.5) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * room / b.width * 0.98).toFixed(2) + 'px';
  }
}
(() => {
  let raf = 0; const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fitBigNumbers); };
  const start = () => {
    new MutationObserver(soon).observe(document.body, { childList: true, characterData: true, subtree: true });
    addEventListener('resize', soon); addEventListener('transitionend', soon, true); addEventListener('animationend', soon, true);
    if (document.fonts) document.fonts.ready.then(soon); soon();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
