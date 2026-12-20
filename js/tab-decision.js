/* The decision: your position, and the five ways it can end, on one time axis (his pick, mock-up D).
   Bar height = tax; position on the axis = the year it comes due; dashed = tax put off or never owed. */
(function () {
  var GIVE = 0.25; // "Give it" shows a quarter of the shares given and the rest sold
  function reveal(node, beat, shown) { // beats already passed stay shown; the newest one fades in
    if (shown === Infinity || beat < shown - 1) node.setAttribute('class', (node.getAttribute('class') || '') + ' fade show');
    else if (beat === shown - 1) { node.setAttribute('class', (node.getAttribute('class') || '') + ' fade'); requestAnimationFrame(function () { requestAnimationFrame(function () { node.classList.add('show'); }); }); }
    else node.setAttribute('class', (node.getAttribute('class') || '') + ' fade');
  }
  function endings(s) {
    var now = sale(), gain = now.gain, five = sale({ value: s.value / 5, basis: s.basis / 5 }),
        give = sale({ value: s.value * (1 - GIVE), basis: s.basis * (1 - GIVE) }), held = s.longTerm;
    return [
      { n: 'Pay it, wisely', d: 'lots · timing · brackets · offsets', blocks: [[0, now]], tot: short(now.total) + ' now', ask: held ? 'Done. Spread out across the market from today.' : 'Waiting past a year first would move this to long-term rates.' },
      { n: 'Spread it', d: 'sell over five years · installment sale', blocks: [0, 1, 2, 3, 4].map(function (i) { return [i, five]; }), tot: short(five.total * 5) + ' over 5 yrs',
        ask: (now.total - five.total * 5 > 500 ? 'About ' + short(now.total - five.total * 5) + ' less tax; ' : 'Little tax saved here; ') + 'the rest stays in one stock meanwhile.' },
      { n: 'Defer it', d: 'exchange fund · Opportunity Zone · borrowing', ghost: [[10, now.total, 'still owed when sold']], tot: '$0 now', ask: 'Locked up seven years or more; the tax travels with it.' },
      { n: 'Give it', d: 'donor-advised fund · charitable trust · family', blocks: [[0, give]], ghostTop: now.total - give.total, tot: short(give.total) + ' if a quarter is given', ask: 'No tax on the shares given; gifts to charity also earn a deduction. A gift is permanent.' },
      { n: 'Hold it', d: 'step-up in basis for heirs', ghost: [[10, now.total, 'gone for heirs (§1014)']], tot: '$0 for heirs', ask: 'All the one-stock risk until then.' }
    ];
  }
  function drawEndings(stage, s, shown) {
    stage.innerHTML = '';
    var W = stage.clientWidth, H = document.body.classList.contains('printing') ? 470 : Math.min(900, Math.max(560, stage.clientHeight)), r = sale(), V = s.value, B = Math.min(s.basis, V), G = Math.max(0, V - B);
    var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Your position and the tax under each of five endings, by year' }, stage);
    // the position
    var pos = el('g', {}, svg), sc = W / Math.max(V, 1), ph = Math.max(26, H * 0.045);
    el('rect', { x: 0, y: 6, width: B * sc, height: ph, fill: 'var(--basis)' }, pos);
    el('rect', { x: B * sc, y: 6, width: G * sc, height: ph, fill: 'var(--goldL)' }, pos);
    el('text', { x: 4, y: 6 + ph + 22, 'font-size': 15, fill: 'var(--mute)' }, pos, short(B) + ' you paid');
    el('text', { x: W, y: 6 + ph + 22, 'font-size': 15, fill: 'var(--gold)', 'text-anchor': 'end' }, pos, short(V) + ' today · ' + short(G) + ' of gain');
    reveal(pos, 0, shown);
    // the rows
    var rows = endings(s), top = 6 + ph + 66, rowH = (H - top - 34) / 5, nameFs = Math.min(34, rowH * 0.26), descFs = W < 1000 ? 13 : 14;
    var probe = el('g', { visibility: 'hidden' }, svg), labW = 0; // the bars start after the longest label
    rows.forEach(function (e) {
      labW = Math.max(labW, el('text', { 'font-size': nameFs, style: 'font-family:var(--serif);font-weight:300' }, probe, e.n).getComputedTextLength(),
                            el('text', { 'font-size': descFs }, probe, e.d).getComputedTextLength());
    });
    svg.removeChild(probe);
    var numW = Math.min(250, W * 0.21),
        tx0 = labW + 18, tw = W - labW - numW - 36, slots = ['Today', 'Year 2', '3', '4', '5', '6', '7', '8', '9', '10', 'Later'], sw = tw / slots.length;
    var axis = el('g', {}, svg);
    slots.forEach(function (t, i) { el('text', { x: tx0 + sw * i + sw / 2, y: top - 12, 'font-size': 12.5, fill: 'var(--mute)', 'text-anchor': 'middle' }, axis, t); });
    reveal(axis, 0, shown);
    svg.dataset.chartLeft = tx0;
    var maxT = Math.max(r.total, 1), hMax = rowH * 0.62, bw = sw * 0.64;
    rows.forEach(function (e, k) {
      var y = top + rowH * k, base = y + rowH * 0.78, g = el('g', {}, svg);
      el('line', { x1: 0, x2: W, y1: y, y2: y, stroke: 'var(--rule)' }, g);
      el('text', { x: 0, y: y + rowH * 0.42, 'font-size': nameFs, style: 'font-family:var(--serif);font-weight:300', 'data-label': 1 }, g, e.n);
      el('text', { x: 0, y: y + rowH * 0.42 + 24, 'font-size': descFs, fill: 'var(--mute)', 'data-label': 1 }, g, e.d);
      el('line', { x1: tx0, x2: tx0 + tw, y1: base, y2: base, stroke: '#cfc6b2' }, g);
      slots.forEach(function (t, i) { el('line', { x1: tx0 + sw * i + sw / 2, x2: tx0 + sw * i + sw / 2, y1: base, y2: base + 5, stroke: '#cfc6b2' }, g); });
      var stackTop = base;
      (e.blocks || []).forEach(function (b) {
        var x = tx0 + sw * b[0] + sw * 0.18, hs = b[1].state / maxT * hMax, hf = b[1].fed / maxT * hMax;
        el('rect', { x: x, y: base - hs, width: bw, height: hs, fill: 'var(--st)' }, g);
        el('rect', { x: x, y: base - hs - hf, width: bw, height: hf, fill: 'var(--cuL)' }, g);
        if (b[0] === 0) stackTop = base - hs - hf;
      });
      if (e.ghostTop > 0) { var gh = e.ghostTop / maxT * hMax; el('rect', { x: tx0 + sw * 0.18, y: stackTop - gh, width: bw, height: gh, fill: 'none', stroke: '#8a8478', 'stroke-dasharray': '5 4', 'stroke-width': 1.4 }, g); }
      (e.ghost || []).forEach(function (q) {
        var h = Math.max(4, q[1] / maxT * hMax), x = tx0 + sw * q[0] + sw * 0.18;
        el('rect', { x: x, y: base - h, width: bw, height: h, fill: 'none', stroke: k === 2 ? 'var(--cuL)' : '#8a8478', 'stroke-dasharray': '5 4', 'stroke-width': 1.4 }, g);
        el('text', { x: x + bw, y: base - h - 9, 'font-size': 13, fill: k === 2 ? 'var(--cu)' : 'var(--mute)', 'text-anchor': 'end' }, g, q[2]);
      });
      el('text', { x: W, y: y + rowH * 0.42, 'font-size': Math.min(28, rowH * 0.22), fill: 'var(--cu)', 'text-anchor': 'end', style: 'font-family:var(--serif);font-weight:300' }, g, e.tot);
      wrap(e.ask, 30).forEach(function (line, j) { el('text', { x: W, y: y + rowH * 0.42 + 24 + j * 18, 'font-size': 13.5, fill: 'var(--ink2)', 'text-anchor': 'end' }, g, line); });
      reveal(g, k + 1, shown);
    });
    var foot = el('g', {}, svg);
    el('line', { x1: 0, x2: W, y1: top + rowH * 5, y2: top + rowH * 5, stroke: 'var(--rule)' }, foot);
    reveal(foot, 5, shown);
  }
  function wrap(t, n) { var out = [], line = ''; t.split(' ').forEach(function (w) { if ((line + w).length > n && line) { out.push(line.trim()); line = ''; } line += w + ' '; }); out.push(line.trim()); return out; }
  /* Why one stock is a bumpier ride: same average return, different compounding. */
  function drawDrag(box, s, shown) {
    box.innerHTML = '';
    var avg = 0.09, sdD = 0.16, sd1 = s.vol, yrs = 20, start = 1e6, gD = avg - sdD * sdD / 2, g1 = avg - sd1 * sd1 / 2;
    var W = box.clientWidth, H = Math.max(300, Math.min(420, W * 0.32)), padL = 70, padR = 230, padT = 20, padB = 34;
    var endD = start * Math.exp(gD * yrs), end1 = start * Math.exp(g1 * yrs), ymax = Math.max(endD, end1) * 1.08;
    var X = function (t) { return padL + (W - padL - padR) * t / yrs; }, Y = function (v) { return padT + (H - padT - padB) * (1 - v / ymax); };
    var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Two growth paths at the same average return' }, box);
    [0, 0.25, 0.5, 0.75, 1].forEach(function (f) { var v = ymax * f; el('line', { x1: padL, x2: W - padR, y1: Y(v), y2: Y(v), stroke: '#ece4d2' }, svg); el('text', { x: padL - 10, y: Y(v) + 4, 'font-size': 12, fill: 'var(--mute)', 'text-anchor': 'end' }, svg, short(v)); });
    [0, 5, 10, 15, 20].forEach(function (t) { el('text', { x: X(t), y: H - 10, 'font-size': 12, fill: 'var(--mute)', 'text-anchor': 'middle' }, svg, t === 0 ? 'Today' : 'Year ' + t); });
    function path(g) { var d = ''; for (var t = 0; t <= yrs; t++) d += (t ? 'L' : 'M') + X(t).toFixed(1) + ',' + Y(start * Math.exp(g * t)).toFixed(1); return d; }
    var pD = el('path', { d: path(gD), fill: 'none', stroke: 'var(--goldL)', 'stroke-width': 3 }, svg);
    var p1 = el('path', { d: path(g1), fill: 'none', stroke: '#8a8478', 'stroke-width': 2.4, 'stroke-dasharray': '7 5' }, svg);
    el('text', { x: X(yrs) + 12, y: Y(endD) + 5, 'font-size': 15, fill: 'var(--gold)' }, svg, 'Spread out: ' + short(endD));
    el('text', { x: X(yrs) + 12, y: Y(endD) + 24, 'font-size': 12.5, fill: 'var(--mute)' }, svg, (gD * 100).toFixed(1) + '% annualized');
    el('text', { x: X(yrs) + 12, y: Y(end1) + 5, 'font-size': 15, fill: '#5f5a50' }, svg, 'One stock: ' + short(end1));
    el('text', { x: X(yrs) + 12, y: Y(end1) + 24, 'font-size': 12.5, fill: 'var(--mute)' }, svg, (g1 * 100).toFixed(1) + '% annualized');
    if (!REDUCED && shown !== Infinity) [pD, p1].forEach(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = p === p1 ? '' : L; p.style.strokeDashoffset = L; p.getBoundingClientRect(); p.style.transition = 'stroke-dashoffset 1.6s var(--ease)'; p.style.strokeDashoffset = 0; });
  }
  registerTab({
    id: 'decision', label: 'The decision',
    beats: ['Your position: what you paid, and what it has grown to.', 'Pay it: the whole tax, today.', 'Spread it: the same sale over five years.',
            'Defer it: no tax now; it is still owed when you sell.', 'Give it: no tax on what you give.', 'Hold it: no tax for heirs, and all the risk until then.',
            'Same average return, different ride: why one stock compounds slower.'],
    draw: function (sec, s, shown) {
      if (!sec.dataset.built) {
        sec.innerHTML = '<div class="eyebrow">Capital gains · Concentrated stock · Tax-efficient investing</div>' +
          '<h1>Every gain has an <em>ending.</em> You choose which one.</h1>' +
          '<p class="lead">Here is your position: what you paid, and what it has grown to. Each way out changes how much tax there is, and when it comes due.</p>' +
          '<div class="stage" id="dec-stage"></div>' +
          '<p class="note">Bar height = tax; position = the year it comes due. &ldquo;Give it&rdquo; assumes a quarter of the shares are given and the rest sold.</p>' +
          '<div class="key"><span><i style="background:var(--basis)"></i>What you paid (basis)</span><span><i style="background:var(--goldL)"></i>Gain: yours</span><span><i style="background:var(--cuL)"></i>Federal tax</span><span><i style="background:var(--st)"></i>State tax</span><span><i style="border:1.5px dashed #8a8478;height:.6em"></i>Tax put off or never owed</span></div>' +
          '<section class="drag" id="dec-drag-sec"><div class="eyebrow" style="margin-top:3.4rem">Why it matters</div><h2>Same average return, a <em>different ride.</em></h2>' +
          '<p class="lead">A single stock swings more than a spread-out portfolio. Even when both average the same return, the bumpier one compounds slower: roughly, the annualized return is the average return minus half the volatility squared.</p>' +
          '<label class="vol">One stock\'s yearly swings (volatility) <input type="range" id="dec-vol" min="20" max="60" step="5" value="35"> <b id="dec-vol-v">35%</b> <span class="note">· spread out: 16% · both have the same 9% average yearly return</span></label>' +
          '<div id="dec-drag"></div>' +
          '<p class="note" style="margin-top:1rem;max-width:80ch">Single stocks can do far worse than a slower path: of every company in the Russell 3000 from 1980 to 2020, 44% fell 70% from their peak and did not recover (J.P. Morgan, "The Agony & the Ecstasy", 2021). And about 4% of U.S. stocks account for all the market\'s net wealth creation since 1926 (Bessembinder, 2018). An illustration, not a forecast.</p></section>';
        sec.dataset.built = 1;
        sec.querySelector('#dec-vol').addEventListener('input', function () { s.vol = +this.value / 100; sec.querySelector('#dec-vol-v').textContent = this.value + '%'; drawDrag(sec.querySelector('#dec-drag'), s, Infinity); });
      }
      var dragSec = sec.querySelector('#dec-drag-sec'), showDrag = shown === Infinity || shown >= 7;
      dragSec.style.display = showDrag ? '' : 'none';
      drawEndings(sec.querySelector('#dec-stage'), s, shown);
      if (showDrag) { drawDrag(sec.querySelector('#dec-drag'), s, shown); if (shown === 7) dragSec.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' }); }
      else if (state.present) sec.scrollIntoView({ block: 'start' });
    }
  });
})();
