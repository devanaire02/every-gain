/* Five endings: pick an ending, see its strategies as cards (each with its own tax timeline and five trade-off
   meters), and open any card for how it works, your numbers, what to watch and the sources. */
(function () {
  var picked = 'pay';
  function timeline(marks, big) { // 11 slots: today, years 2–10, later
    var W = big ? 440 : 220, H = big ? 54 : 30, sw = W / 11, base = H - (big ? 16 : 6), out = '<svg class="tl" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="When the tax comes due">';
    out += '<line x1="0" x2="' + W + '" y1="' + base + '" y2="' + base + '" stroke="#cfc6b2"/>';
    for (var i = 0; i < 11; i++) out += '<line x1="' + (sw * i + sw / 2) + '" x2="' + (sw * i + sw / 2) + '" y1="' + base + '" y2="' + (base + 3) + '" stroke="#cfc6b2"/>';
    marks.forEach(function (m) {
      var x = sw * m[0] + sw * 0.2, w = sw * 0.6, h = base - (big ? 6 : 3), y = base - h;
      if (m[1] === 't') out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="var(--cuL)"/>';
      else if (m[1] === 'd') out += '<rect x="' + (x + .7) + '" y="' + (y + .7) + '" width="' + (w - 1.4) + '" height="' + (h - 1.4) + '" fill="none" stroke="var(--cuL)" stroke-dasharray="3 2.5" stroke-width="1.4"/>';
      else out += '<rect x="' + (x + .7) + '" y="' + (y + .7) + '" width="' + (w - 1.4) + '" height="' + (h - 1.4) + '" fill="none" stroke="#9a9488" stroke-dasharray="3 2.5" stroke-width="1.4"/><line x1="' + (x + 3) + '" x2="' + (x + w - 3) + '" y1="' + (y + 3) + '" y2="' + (base - 3) + '" stroke="#9a9488"/>';
    });
    if (big) ['Today', 'Year 5', 'Year 10', 'Later'].forEach(function (t, j) { var i = [0, 4, 9, 10][j]; out += '<text x="' + (sw * i + sw / 2) + '" y="' + (H - 2) + '" font-size="11" fill="var(--mute)" text-anchor="middle">' + t + '</text>'; });
    return out + '</svg>';
  }
  function meters(m, labels) {
    return '<div class="meters">' + METERS.map(function (k) {
      var v = m[k[0]] || 0, dots = ''; for (var i = 1; i <= 5; i++) dots += '<i' + (i <= v ? ' class="on"' : '') + '></i>';
      return '<span class="mt" title="' + k[1] + ': ' + v + ' of 5">' + (labels ? '<b>' + k[1] + '</b>' : k[2]) + '<span class="dots">' + dots + '</span></span>';
    }).join('') + '</div>';
  }
  function endingMarks(id) {
    return { pay: [[0, 't']], spread: [[0, 't'], [1, 't'], [2, 't'], [3, 't'], [4, 't']], defer: [[7, 'd']], give: [[0, 'n']], hold: [[10, 'n']] }[id];
  }
  function drawerHTML(st) {
    var e = ENDINGS.filter(function (x) { return x.id === st.ending; })[0];
    return '<div class="eyebrow">' + e.name + '</div><h3>' + st.name + '</h3><p>' + st.short + '</p>' + timeline(stratWhen(st), true) +
      '<p class="src" style="margin-top:.2rem">Solid: tax due. Dashed: put off, still owed. Crossed: never owed.</p>' +
      '<h4>How it works</h4><ul>' + st.how.map(function (h) { return '<li>' + h + '</li>'; }).join('') + '</ul>' +
      '<h4>With your numbers</h4><div class="ex">' + st.example() + '</div>' +
      '<h4>Trade-offs <span class="src" style="text-transform:none;letter-spacing:0">(our judgment; 5 is the friendlier end)</span></h4>' + meters(st.meters, true) +
      '<h4>Watch for</h4><ul>' + st.watch.map(function (h) { return '<li>' + h + '</li>'; }).join('') + '</ul>' +
      (st.link ? '<p><a href="' + st.link[0] + '" target="_blank" rel="noopener">' + st.link[1] + ' →</a></p>' : '') +
      (st.cite.length ? '<h4>Sources</h4><p class="src">' + st.cite.join('; ') + '</p>' : '');
  }
  window.stratDrawer = drawerHTML; // Side by side opens the same detail
  function renderCards(sec) {
    var box = sec.querySelector('#end-cards'), e = ENDINGS.filter(function (x) { return x.id === picked; })[0];
    box.innerHTML = '';
    el('p', { class: 'end-line' }, box, e.line);
    var grid = el('div', { class: 'cards' }, box);
    STRATS.filter(function (s) { return s.ending === picked; }).forEach(function (st) {
      var b = el('button', { class: 'card strat', type: 'button', 'data-strat': st.id, 'data-drawer': 1 }, grid);
      b.innerHTML = '<span class="ct">' + st.name + (st.timely ? ' <em class="tag">timely</em>' : '') + '</span><span class="cd">' + st.short + '</span>' + timeline(stratWhen(st)) +
        '<span class="hu">' + stratText(st.effect) + '</span>' + meters(st.meters);
      b.addEventListener('click', function (ev) { ev.stopPropagation(); openDrawer(drawerHTML(st)); });
    });
    var mk = el('p', { class: 'note' }, box);
    mk.innerHTML = 'Each row of dots runs to five, the friendlier end of that trade-off: ' + METERS.map(function (k) { return k[1].toLowerCase(); }).join(', ') + '. Our judgment, not a rating.';
  }
  function pick(sec, id, scroll) {
    picked = id;
    $$('.lane', sec).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.ending === id); b.classList.toggle('dim', b.dataset.ending !== id); });
    renderCards(sec);
    if (scroll) sec.querySelector('#end-cards').scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' });
  }
  registerTab({
    id: 'endings', label: 'Five endings',
    beats: ['Five ways a gain can end: each trades tax, time and risk differently.'].concat(ENDINGS.map(function (e) { return e.name + ': ' + e.line.charAt(0).toLowerCase() + e.line.slice(1); })),
    draw: function (sec, s, shown) {
      if (!sec.dataset.built) {
        sec.innerHTML = '<div class="eyebrow">Five endings · ' + STRATS.length + ' strategies</div><h2>Five ways a gain can <em>end.</em></h2>' +
          '<p class="lead">Every strategy ends a gain in one of five ways. Choose one to see its strategies, each with its own timeline for when the tax comes due. Click a strategy for the detail with your numbers.</p>' +
          '<div class="lanes" id="end-lanes"></div><div id="end-cards"></div>' +
          '<div class="also"><div><div class="eyebrow">Also worth knowing</div><ul>' + POINTERS.map(function (p) { return '<li><b>' + p[0] + '.</b> ' + p[1] + ' <span class="src">' + (/^https/.test(p[2]) ? '<a href="' + p[2] + '" target="_blank" rel="noopener">Open →</a>' : p[2]) + '</span></li>'; }).join('') + '</ul></div>' +
          '<div><div class="eyebrow">Left out, and why</div><ul>' + LEFT_OUT.map(function (p) { return '<li><b>' + p[0] + '.</b> ' + p[1] + ' <span class="src">' + p[2] + '</span></li>'; }).join('') + '</ul></div></div>';
        sec.dataset.built = 1;
        var lanes = sec.querySelector('#end-lanes');
        ENDINGS.forEach(function (e) {
          var n = STRATS.filter(function (x) { return x.ending === e.id; }).length;
          var b = el('button', { class: 'lane', type: 'button', 'data-ending': e.id }, lanes);
          b.innerHTML = '<span class="ct">' + e.name + '</span>' + timeline(endingMarks(e.id)) + '<span class="cd">' + e.line + '</span><span class="hu">' + n + ' strategies</span>';
          b.addEventListener('click', function () { if (!state.present) pick(sec, e.id, true); });
        });
      }
      if (shown !== Infinity) { // presenting: beat 1 shows all five; beats 2–6 pick each ending in turn
        if (shown <= 1) { $$('.lane', sec).forEach(function (b) { b.setAttribute('aria-pressed', false); b.classList.remove('dim'); }); sec.querySelector('#end-cards').innerHTML = ''; }
        else pick(sec, ENDINGS[Math.min(shown - 2, 4)].id, false);
      } else pick(sec, picked, false);
    }
  });
})();
