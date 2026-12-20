/* One stock: the clocks that change the tax (mock-up C, in dollars), selling in stages, the rules for insiders,
   and net unrealized appreciation for company stock in a 401(k). */
(function () {
  var dot = 1;
  function g() { return Math.max(0, state.value - state.basis); }
  function capRow() { return CG[state.year] || CG[2027]; }
  function qsbs() { var x = Math.min(g(), Math.max(capRow().qsbs.cap, 10 * state.basis));
    return qsbsTax({ value: state.value, basis: state.basis, longTerm: true, other: state.other, fs: state.fs, state: state.stateCode, year: state.year }, x); }
  var DOTS = [
    { at: 0, t: 'Today', s: 'lots and harvesting', head: 'Choose lots, harvest losses',
      n: function () { var big = Math.max(state.value, state.basis + 100000); return short(sale({ value: big }).total - sale({ value: big, basis: state.basis + 100000 }).total); }, // a loss cancels gain at the top of the stack
      u: 'of tax that every $100,000 of harvested losses cancels',
      d: 'Losses realized anywhere in the portfolio cancel gains in the stock, dollar for dollar. Naming high-cost lots shrinks the gain on what you do sell.' },
    { at: 1, t: 'A year and a day', s: 'short- to long-term', head: 'Wait for the long-term rates',
      n: function () { return short(Math.max(0, sale({ longTerm: false }).total - sale({ longTerm: true }).total)); },
      u: 'less tax on your position, sold long-term instead of short-term',
      d: 'Held a year or less, the gain is taxed like salary. One day past the first anniversary, the long-term rates apply.' },
    { at: 2.3, t: 'Next tax year', s: 'staged selling', head: 'Split the sale across tax years',
      n: function () { return short(Math.max(0, sale().total - 2 * sale({ value: state.value / 2, basis: state.basis / 2 }).total)); },
      u: 'saved by selling half in December and half in January',
      d: 'Two tax years mean two runs through the lower bands. The shares sold in January carry their risk for a few more weeks.' },
    { at: 4, t: '3 · 4 · 5 years', s: 'qualified small business stock', head: 'Qualified small business stock',
      n: function () { return short(qsbs().excluded); },
      u: function () { var q = qsbs(), sn = LAW.state[state.stateCode].name.replace(/ \(top rate\)/, '');
        return 'of ' + (q.stateOwed ? 'federal ' : '') + 'tax excluded after five years, if your shares qualified (' + state.year + ' cap ' + short(capRow().qsbs.cap) + ')' +
          (q.stateOwed ? '<span class="stq">' + sn + ' still taxes the excluded gain: <b>' + short(q.stateOwed) + '</b></span>' : ''); },
      d: 'Original-issue stock in a qualifying C corporation, issued after July 4, 2025: 50% of the gain excluded after three years, 75% after four, all of it after five, up to the cap.' },
    { at: 5.6, t: '7 years', s: 'exchange fund', head: 'Exchange fund',
      n: function () { return short(sale().total); }, u: 'of tax not paid at the exchange; still owed when you sell what comes out',
      d: 'Your shares join a pooled portfolio, with no tax on the exchange. After seven years you can leave with a basket of the fund\'s holdings at your old cost.' },
    { at: 7.2, t: '10 years', s: 'Opportunity Zone', head: 'Opportunity Zone fund',
      n: function () { return state.year >= 2027 ? short(sale().total * capRow().oz.step5) : '$0'; },
      u: function () { return state.year >= 2027 ? 'of the tax excused after five years (10% of the gain; 30% for rural funds), plus no tax on the fund\'s own growth after ten' : 'deferred under the old rules, which end December 31, 2026. A gain from about July 2026 on can still be invested in early 2027, within 180 days of the sale, under the new rules (IRC §1400Z-2, as amended by P.L. 119-21).'; },
      d: 'Reinvest the gain within 180 days in a qualified fund. From 2027: tax put off five years, then reduced; hold ten years and the fund\'s growth is free of tax.' },
    { at: 9, t: 'A lifetime', s: 'step-up for heirs', head: 'Step-up in basis',
      n: function () { return short(sale().total); }, u: 'of tax that disappears for heirs, if the stock holds its value',
      d: 'Inherited shares take their value at death as their cost. The trade-off is every year of one-stock risk until then.' }
  ];
  function drawClock(box, shown) {
    box.innerHTML = '';
    var W = box.clientWidth, H = 300, x0 = 24, x1 = W - 24, X = function (a) { return x0 + (x1 - x0) * a / 9; }, y = H / 2;
    var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Milestones that change the tax' }, box);
    el('line', { x1: x0, x2: x1, y1: y, y2: y, stroke: '#8f897c', 'stroke-width': 1.4 }, svg);
    var cur = shown === Infinity ? dot : Math.max(0, Math.min(6, shown - 1));
    DOTS.forEach(function (d, i) {
      var up = i % 2 === 0, x = X(d.at), ty = up ? 34 : H - 46, anchor = i === 0 ? 'start' : i === 6 ? 'end' : 'middle';
      var gq = el('g', { class: 'cdot', 'data-dot': i, tabindex: 0, role: 'button', 'aria-label': d.t + ': ' + d.s }, svg);
      el('line', { x1: x, x2: x, y1: up ? ty + 26 : y + 10, y2: up ? y - 10 : ty - 18, stroke: 'var(--goldL)', 'stroke-dasharray': '2 4' }, gq);
      el('text', { x: x, y: ty, 'font-size': 16, 'font-weight': 500, fill: 'var(--ink)', 'text-anchor': anchor }, gq, d.t);
      el('text', { x: x, y: ty + 19, 'font-size': 13.5, fill: 'var(--mute)', 'text-anchor': anchor }, gq, d.s);
      el('circle', { cx: x, cy: y, r: i === cur ? 11 : 8, fill: i === cur ? 'var(--goldL)' : 'var(--page)', stroke: 'var(--gold)', 'stroke-width': 1.8 }, gq);
      el('rect', { x: x - 60, y: up ? ty - 20 : y - 14, width: 120, height: up ? y - ty + 34 : ty - y + 40, fill: 'transparent' }, gq);
      var go = function () { if (!state.present) { dot = i; render(); } };
      gq.addEventListener('click', go); gq.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    });
    var d = DOTS[cur], card = $('#stk-detail');
    card.innerHTML = '<div class="lab">' + d.t + '</div><h3>' + d.head + '</h3><div class="big g">' + d.n() + '</div><div class="sub">' + (typeof d.u === 'function' ? d.u() : d.u) + '</div><p>' + d.d + '</p>';
  }
  function drawStaged(box) {
    var n = +$('#stg-years').value, V = state.value, B = Math.min(state.basis, V), per = sale({ value: V / n, basis: B / n }), one = sale();
    $('#stg-years-v').textContent = n + (n === 1 ? ' year' : ' years');
    box.innerHTML = '';
    var W = box.clientWidth, H = 260, padB = 30, cols = 5, cw = (W - 20) / cols, maxV = V || 1, sc = (H - padB - 30) / maxV;
    var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Tax and remaining stock by year' }, box);
    for (var i = 0; i < cols; i++) {
      var x = 10 + cw * i, bw = cw * 0.28, base = H - padB;
      el('text', { x: x + cw / 2, y: H - 8, 'font-size': 13, fill: 'var(--mute)', 'text-anchor': 'middle' }, svg, i === 0 ? 'This year' : 'Year ' + (i + 1));
      if (i >= n) { el('text', { x: x + cw / 2, y: base - 10, 'font-size': 12.5, fill: '#a39d90', 'text-anchor': 'middle' }, svg, 'all sold'); continue; }
      var left = V * (1 - (i + 1) / n), hs = Math.max(2, per.state * sc), hf = Math.max(2, per.fed * sc);
      el('rect', { x: x + cw * 0.18, y: base - left * sc, width: bw, height: left * sc, fill: 'var(--goldL)' }, svg);
      el('rect', { x: x + cw * 0.18 + bw + 6, y: base - hs, width: bw, height: hs, fill: 'var(--st)' }, svg);
      el('rect', { x: x + cw * 0.18 + bw + 6, y: base - hs - hf, width: bw, height: hf, fill: 'var(--cuL)' }, svg);
      el('text', { x: x + cw * 0.18 + bw * 1.5 + 6, y: base - hs - hf - 8, 'font-size': 13, fill: 'var(--cu)', 'text-anchor': 'middle' }, svg, short(per.total));
      if (left > 0) el('text', { x: x + cw * 0.18 + bw / 2, y: base - left * sc - 8, 'font-size': 12.5, fill: 'var(--gold)', 'text-anchor': 'middle' }, svg, short(left));
    }
    var tot = per.total * n, out = $('#stg-out');
    out.dataset.total = Math.round(tot); out.dataset.one = Math.round(one.total);
    out.innerHTML = '<div><span class="k">Over ' + n + (n === 1 ? ' year' : ' years') + '</span><span class="v cu">' + short(tot) + '</span></div><div><span class="k">All this year</span><span class="v">' + short(one.total) + '</span></div><div><span class="k">Difference</span><span class="v g">' + short(one.total - tot) + '</span></div>' +
      '<p class="note">Same scale for stock and tax. Assumes the same other income and today\'s value each year; the unsold shares rise and fall with the stock.</p>';
  }
  function drawNua() {
    var v = num($('#nua-value').value), b = Math.min(num($('#nua-basis').value), v), r = nua({ value: v, basis: b, other: state.other, fs: state.fs, state: state.stateCode, year: state.year });
    var out = $('#nua-out'); out.dataset.nua = Math.round(r.nuaPath); out.dataset.ira = Math.round(r.iraPath);
    out.innerHTML = '<div><span class="k">Take the shares out (NUA)</span><span class="v cu">' + short(r.nuaPath) + '</span><small>' + short(r.basisTax) + ' on the cost now, ' + short(r.gainTax) + ' on the growth when sold</small></div>' +
      '<div><span class="k">Roll to an IRA, withdraw it all</span><span class="v">' + short(r.iraPath) + '</span><small>all as ordinary income' + (state.stateCode === 'IL' ? '; Illinois does not tax either distribution' : '') + '</small></div>' +
      '<div><span class="k">Difference</span><span class="v g">' + short(r.iraPath - r.nuaPath) + '</span><small>assumes the shares are sold soon after; IRA withdrawals spread over years would cost less than shown</small></div>';
  }
  registerTab({
    id: 'stock', label: 'One stock',
    beats: DOTS.map(function (d) { return d.t + ': ' + d.head.charAt(0).toLowerCase() + d.head.slice(1) + '.'; }),
    draw: function (sec, s, shown) {
      if (!sec.dataset.built) {
        sec.innerHTML = '<div class="kicker">One stock</div><h2>With one stock, <b>time</b> is the lever.</h2>' +
          '<p class="lead">Most of the rules that shrink the tax are clocks: a year and a day, the next tax year, three to five years, seven, ten, a lifetime. Choose a point on the line to see what it is worth on your position.</p>' +
          '<div class="clockrow"><div id="stk-clock"></div><div class="onyxcard" id="stk-detail"></div></div>' +
          '<section class="split2"><div><div class="eyebrow">Selling in stages</div><h3 class="h3">The same sale, over more tax years</h3>' +
          '<label class="vol">Spread the sale over <input type="range" id="stg-years" min="1" max="5" step="1" value="5"> <b id="stg-years-v">5 years</b></label>' +
          '<div id="stg-chart"></div><div class="key"><span><i style="background:var(--goldL)"></i>Stock still held</span><span><i style="background:var(--cuL)"></i>Federal tax</span><span><i style="background:var(--st)"></i>State tax</span></div></div>' +
          '<div class="totals" id="stg-out"></div></section>' +
          '<section class="split2 even"><div class="box"><div class="eyebrow">For insiders</div><h3 class="h3">Officers, directors and large holders</h3>' +
          '<p><b>Rule 10b5-1 plans</b> set the sales in advance, while you hold no inside information, so they can go ahead during blackout periods. The first trade waits: for officers and directors, the later of 90 days or two business days after the quarter\'s results are filed (no more than 120 days); for others, 30 days. One plan at a time, in most cases.</p>' +
          '<p><b>Rule 144</b> governs restricted and control shares: a six-month holding period (one year for companies that do not file reports), and for affiliates a limit each three months of the greater of 1% of the shares outstanding or the average weekly trading volume over the prior four weeks, with Form 144 filed for larger sales.</p>' +
          '<p class="note">17 CFR 240.10b5-1(c)(1)(ii)(B); 17 CFR 230.144(d), (e), (h).</p></div>' +
          '<div class="box"><div class="eyebrow">Company stock in a 401(k)</div><h3 class="h3">Net unrealized appreciation</h3>' +
          '<label class="row lt">Shares\' value in the plan<input id="nua-value" inputmode="numeric" value="1,000,000"></label>' +
          '<label class="row lt">The plan\'s cost for them<input id="nua-basis" inputmode="numeric" value="100,000"></label>' +
          '<div class="totals" id="nua-out"></div><p class="note">Uses your other income, state and filing status from the panel. IRC §402(e)(4); Treas. Reg. §1.402(a)-1(b); §1.1411-8 (not net investment income); 35 ILCS 5/203(a)(2)(F).</p></div></section>';
        sec.dataset.built = 1;
        sec.querySelector('#stg-years').addEventListener('input', function () { drawStaged(sec.querySelector('#stg-chart')); });
        ['#nua-value', '#nua-basis'].forEach(function (q) {
          var e = sec.querySelector(q); e.addEventListener('input', drawNua);
          e.addEventListener('blur', function () { var v = num(this.value); this.value = v ? v.toLocaleString('en-US') : '0'; });
        });
      }
      drawClock(sec.querySelector('#stk-clock'), shown);
      drawStaged(sec.querySelector('#stg-chart')); drawNua();
      if (shown !== Infinity) sec.scrollIntoView({ block: 'start' });
    }
  });
})();
