/* What's timely: dated items for the selected year, read from TIMELY (next to the figures). */
registerTab({
  id: 'timely', label: "What's timely", beats: ['What is timely this year.'],
  draw: function (sec, s) {
    var y = TIMELY[s.year] ? s.year : Math.max.apply(null, Object.keys(TIMELY).map(Number));
    var items = TIMELY[y], f = FIG[s.year] || FIG[y];
    sec.innerHTML = '<div class="eyebrow">What&rsquo;s timely · ' + y + '</div><h2>What changes, and <em>when.</em></h2>' +
      '<p class="lead">Dates and rules that matter in ' + y + '. Switch the year at the top to see ' + (y === 2026 ? '2027' : '2026') + '.</p>' +
      '<ol class="timely">' + items.map(function (it) {
        var t = typeof it.text === 'function' ? it.text(y, s.fs) : it.text;
        return '<li><div class="when">' + it.when + '</div><div><h3 class="h3">' + it.t + '</h3><p>' + t + '</p><p class="note">' + it.cite + '</p></div></li>';
      }).join('') + '</ol>' +
      '<div class="related"><div class="eyebrow">Related tools</div><div class="rel">' + [
        ['https://devanaire02.github.io/limits-and-levers/', 'Limits & Levers', 'Every yearly limit and threshold, in one place.'],
        ['https://devanaire02.github.io/bucket-to-bracket/', 'Bucket-to-Bracket', 'Which account to draw from, year by year.'],
        ['https://devanaire02.github.io/estate-tax-strategies/', 'Estate Tax Strategies', 'Trusts and gifts that keep future growth outside the estate.'],
        ['https://devanaire02.github.io/estate-planning/', 'All estate tools', 'The estate planning hub.']
      ].map(function (r) { return '<a href="' + r[0] + '" target="_blank" rel="noopener"><b>' + r[1] + ' →</b><span>' + r[2] + '</span></a>'; }).join('') + '</div></div>' +
      '<p class="note" style="margin-top:2rem">Figures for ' + y + ' checked ' + fmtDate(f.lastVerified) + '. Law checked Dec 19, 2026.</p>';
  }
});
