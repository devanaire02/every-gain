/* Side by side: every strategy in one table, banded by ending, with filters for what matters most.
   Only the hovered column is shaded; the ending bands stay. A row click opens that strategy's detail. */
(function () {
  var CHIPS = [['all', 'All'], ['upside', 'Keep upside'], ['risk', 'Cut risk'], ['income', 'Income'], ['give', 'Give'], ['family', 'Family'], ['thisyear', 'Lower this year\'s tax']];
  var COLS = [['name', 'Strategy'], ['effect', 'Effect on the gain'], ['howLong', 'How long'], ['fit', 'Best fit'], ['tradeoff', 'Key trade-off']];
  var chip = 'all';
  function filter(sec) {
    $$('[data-chip]', sec).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.chip === chip); });
    $$('#cmp-table tbody tr[data-strat]', sec).forEach(function (r) { r.hidden = chip !== 'all' && r.dataset.tags.split(' ').indexOf(chip) < 0; });
    $$('#cmp-table tbody tr.band', sec).forEach(function (b) {
      var any = $$('#cmp-table tbody tr[data-ending="' + b.dataset.band + '"]', sec).some(function (r) { return !r.hidden; }); b.hidden = !any;
    });
  }
  registerTab({
    id: 'compare', label: 'Side by side', beats: ['Every strategy side by side.'],
    draw: function (sec) {
      if (!sec.dataset.built) {
        sec.innerHTML = '<div class="eyebrow">Side by side · ' + STRATS.length + ' strategies</div><h2>Every strategy, <em>side by side.</em></h2>' +
          '<p class="lead">Filter by what matters most. Click a row for how it works, your numbers and the sources.</p>' +
          '<div class="chips">' + CHIPS.map(function (c) { return '<button type="button" class="chip" data-chip="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
          '<div class="tablewrap"><table id="cmp-table"><thead><tr>' + COLS.map(function (c, i) { return '<th data-col="' + i + '">' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody></tbody></table></div>';
        sec.dataset.built = 1;
        $$('[data-chip]', sec).forEach(function (b) { b.addEventListener('click', function () { chip = b.dataset.chip; filter(sec); }); });
        var tb = sec.querySelector('tbody');
        tb.addEventListener('mouseover', function (e) { var td = e.target.closest('[data-col]'); $$('#cmp-table .hov', sec).forEach(function (c) { c.classList.remove('hov'); }); if (td) $$('#cmp-table [data-col="' + td.dataset.col + '"]', sec).forEach(function (c) { c.classList.add('hov'); }); });
        tb.addEventListener('mouseleave', function () { $$('#cmp-table .hov', sec).forEach(function (c) { c.classList.remove('hov'); }); });
      }
      var tb = sec.querySelector('tbody'); tb.innerHTML = '';
      ENDINGS.forEach(function (e) {
        var band = el('tr', { class: 'band', 'data-band': e.id }, tb); el('td', { colspan: COLS.length }, band).innerHTML = '<b>' + e.name + '</b> <span>' + e.line + '</span>';
        STRATS.filter(function (st) { return st.ending === e.id; }).forEach(function (st) {
          var tr = el('tr', { 'data-strat': st.id, 'data-ending': e.id, 'data-tags': st.tags.join(' '), 'data-drawer': 1, tabindex: 0 }, tb);
          COLS.forEach(function (c, i) { var td = el('td', { 'data-col': i }, tr); td.textContent = stratText(st[c[0]]); });
          var open = function (ev) { ev.stopPropagation(); openDrawer(stratDrawer(st)); };
          tr.addEventListener('click', open); tr.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') open(ev); });
        });
      });
      filter(sec);
    }
  });
})();
