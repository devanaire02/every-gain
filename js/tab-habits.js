/* Everyday habits: the small, repeatable ways to keep more of every gain. Each card carries one live number
   from the year's figures and the panel's inputs; a click opens the detail and its sources in the drawer. */
(function () {
  function taxable(s) { return Math.max(0, s.other - yearFigs(s.year)[s.fs].std); }
  function marginal(s) { // federal ordinary rate on the next dollar
    var t = taxable(s); return ordinaryTax(t + 100, s.fs, s.year) / 100 - ordinaryTax(t, s.fs, s.year) / 100;
  }
  function niitApplies(s) { return s.other > LAW.niit[s.fs]; }
  function rate(x) { return (Math.round(x * 1000) / 10).toString().replace(/\.0$/, '') + '%'; }
  var B2B = 'https://devanaire02.github.io/bucket-to-bracket/';
  var CARDS = [
    { id: 'lots', t: 'Choose which shares you sell', n: function (s) { return money(16000 - 2000); }, u: 'less gain on the same sale',
      d: 'Bought at different prices? Name the lots you sell. Selling the highest-cost shares first can shrink the gain on the very same sale.',
      more: function () { return '<p>Shares bought at different times are separate lots, each with its own cost. Unless you name the lots at the sale, most firms assume first in, first out: the oldest, usually cheapest, shares go first.</p>' +
        '<div class="ex">Three lots of 100 shares, bought at $40, $120 and $180. The stock is at $200, and you sell 100 shares.<br>Oldest first: $16,000 of gain. Highest cost first: $2,000 of gain. Same sale, $14,000 less gain.</div>' +
        '<p>Lots held more than a year are taxed at the lower long-term rates, so the best lot is not always the highest-cost one.</p><p class="src">Treas. Reg. §1.1012-1(c) (identifying shares sold); IRC §1222.</p>'; } },
    { id: 'year', t: 'A year and a day', n: function (s) { var a = saleTax({ value: 100000, basis: 0, longTerm: false, other: s.other, fs: s.fs, state: s.stateCode, year: s.year }), b = saleTax({ value: 100000, basis: 0, longTerm: true, other: s.other, fs: s.fs, state: s.stateCode, year: s.year }); return money(a.total - b.total); }, u: 'less tax on a $100,000 gain, held past a year',
      d: 'Gains on shares held a year or less are taxed like salary. One more day can move them to the long-term rates.',
      more: function () { return '<p>A gain is long-term when the shares were held more than one year: from the day after you bought them through the day you sell. Short-term gains are taxed at ordinary income rates, up to 37% in 2026; long-term gains at 0%, 15% or 20%, plus the 3.8% net investment income tax above its threshold.</p><p class="src">IRC §1(h), §1222, §1411; IRS Publication 550.</p>'; } },
    { id: 'loss', t: 'Put losses to work', n: function (s) { return money(3000 * (marginal(s) + stateRate(s.stateCode))); }, u: 'a year from $3,000 of loss against income',
      d: 'Losses cancel gains first. Up to $3,000 more a year comes off other income, and the rest carries forward with no end date.',
      more: function () { return '<p>Realized losses offset realized gains, dollar for dollar. Losses beyond your gains reduce other income by up to $3,000 a year ($1,500 if married filing separately), and anything left carries forward until it is used.</p>' +
        '<h4>The wash-sale rule</h4><p>If you buy the same or a substantially identical security within 30 days before or after the sale, the loss is put off: it is added to the cost of the new shares. That includes purchases in your IRA (the loss is then lost for good) and, under the IRS view, your spouse\'s purchases.</p><p class="src">IRC §1211(b), §1212(b), §1091; Rev. Rul. 2008-5; IRS Publication 550.</p>'; } },
    { id: 'zero', t: 'Room at 0%', n: function (s) { return money(zeroRoom({ other: s.other, fs: s.fs, year: s.year })); }, u: function (s) { return 'of long-term gain taxed at 0% in ' + s.year; },
      d: 'In a low-income year, gains that fit under the 0% line cost no federal tax. Selling and buying back resets your cost higher.',
      more: function (s) { var f = yearFigs(s.year)[s.fs]; return '<p>Long-term gains are taxed at 0% while taxable income stays under ' + money(f.cg0) + ' (' + (s.fs === 'MFJ' ? 'married filing jointly' : 'single') + ', ' + s.year + '). The room is that line minus your other taxable income. A sabbatical, the years between retirement and Social Security, or a year with a large deduction can open it.</p>' +
        '<p>The wash-sale rule only applies to losses, so you can sell at a gain and buy back the same day; the new cost is higher, and future gains are smaller. State tax may still apply: Illinois taxes the gain at 4.95%.</p><p class="src">IRC §1(h); IRS Rev. Proc. ' + yearFigs(s.year).docs.rp + '.</p>'; } },
    { id: 'fund', t: 'Mind the year-end payout', n: function (s) { return money(saleTax({ value: 8000, basis: 0, longTerm: true, other: s.other, fs: s.fs, state: s.stateCode, year: s.year }).total); }, u: 'of tax on an 8% payout from a $100,000 fund',
      d: 'Funds pay out their gains each year, often in December. Buying just before the payout means tax on gains you never had.',
      more: function () { return '<p>Mutual funds must distribute net realized gains each year. Buy in early December and a fund paying 8% hands you $8,000 of taxable gain on a $100,000 purchase, while the share price falls by the same amount.</p>' +
        '<p>Exchange-traded funds can usually avoid most payouts: when shares are redeemed, they hand over low-cost stock in kind instead of selling it. In a taxable account, that difference compounds.</p><p class="src">IRC §852(b)(3); IRC §852(b)(6) (in-kind redemptions).</p>'; } },
    { id: 'muni', t: 'Municipal bonds, at your rate', n: function (s) { var r = marginal(s) + (niitApplies(s) ? LAW.niit.rate : 0); return (3.5 / (1 - r)).toFixed(2) + '%'; }, u: 'a taxable bond would have to pay to match a 3.50% municipal',
      d: 'Interest on most municipal bonds skips federal tax. What it is worth depends on your bracket, and on your state.',
      more: function (s) { var r = marginal(s), n = niitApplies(s) ? LAW.niit.rate : 0; return '<p>Taxable-equivalent yield = municipal yield ÷ (1 − your federal rate). At ' + rate(r) + (n ? ' plus the 3.8% net investment income tax' : '') + ', a 3.50% municipal bond matches a taxable bond paying ' + (3.5 / (1 - r - n)).toFixed(2) + '%.</p>' +
        '<p><b>Illinois taxes most municipal bond interest,</b> including most Illinois issues: only bonds named in Illinois law are exempt, and only when held directly, not through a fund. Many other states exempt their own bonds.</p><p class="src">IRC §103; Illinois Department of Revenue Publication 101 (Pub-101), Income Exempt from Tax; 86 Ill. Adm. Code 100.2470(f).</p>'; } },
    { id: 'loc', t: 'Put each holding in its best account', n: function (s) { return rate(marginal(s)) + ' vs ' + rate(s.other > yearFigs(s.year)[s.fs].cg15 ? 0.20 : 0.15); }, u: 'your rate on interest vs. on long-term gains',
      d: 'Interest is taxed like salary; long-term gains and qualified dividends at lower rates. Bonds often sit better in IRAs, stocks in taxable accounts.',
      more: function () { return '<p>Same investments, different accounts, different tax. Holdings that throw off ordinary income (taxable bonds, REITs, high-turnover funds) lose more to tax in a taxable account; broad stock funds lose less. Roth accounts suit what you expect to grow the most.</p><p>The trade-off: it makes each account look different, and rebalancing has to be done across all of them.</p><p class="src">IRC §1(h)(11) (qualified dividends); §408, §408A.</p>'; } },
    { id: 'rebal', t: 'Rebalance without selling', n: function (s) { var v = s.value * 0.05, b = s.value > 0 ? v * s.basis / s.value : 0; return money(saleTax({ value: v, basis: b, longTerm: s.longTerm, other: s.other, fs: s.fs, state: s.stateCode, year: s.year }).total); }, u: 'of tax to trim 5% of your position in a taxable account; $0 inside an IRA',
      d: 'Steer new money, dividends and gifts toward what is underweight, and do the selling inside IRAs, where trades cost no tax.',
      more: function () { return '<p>Rebalancing keeps risk where you meant it to be, but selling winners in a taxable account sets off tax. Ways around it: direct new contributions and dividends to what is underweight, trade inside IRAs and 401(k)s, give appreciated shares instead of cash, and harvest losses as they appear.</p><p class="src">IRC §408(e) (IRAs are not taxed on their trades).</p>'; } },
    { id: 'order', t: 'Withdraw in a deliberate order', n: function (s) { return money(yearFigs(s.year)[s.fs].cg15); }, u: function (s) { return 'of taxable income before gains reach 20% (' + s.year + ')'; },
      d: 'Which account you draw from each year changes your bracket, your gain rate and your Medicare premium. Fill the low brackets on purpose.',
      link: B2B, linkText: 'Bucket-to-Bracket',
      more: function () { return '<p>A common order is taxable account first, then pre-tax, then Roth, but filling low brackets each year with IRA withdrawals or Roth conversions, while taking gains inside the 0% or 15% band, often costs less over a lifetime.</p><p><a href="' + B2B + '" target="_blank" rel="noopener">Bucket-to-Bracket</a> shows the brackets filling year by year.</p><p class="src">IRC §1, §1(h), §408A(d)(3).</p>'; } },
    { id: 'budget', t: 'A yearly gain budget', n: function (s) { var f = yearFigs(s.year)[s.fs], room = Math.max(0, f.cg15 - taxable(s)), g = Math.max(0, s.value - s.basis); return room > 0 ? (g > 0 ? Math.ceil(g / room) + (Math.ceil(g / room) === 1 ? ' year' : ' years') : '—') : 'No room'; }, u: 'to realize your gain without crossing the 20% line',
      d: 'Moving an old portfolio? Set a ceiling on the gain you take each year, and move what fits, starting with the lots that cost the least tax.',
      more: function (s) { var f = yearFigs(s.year)[s.fs]; return '<p>Pick a yearly gain limit, often the top of the 15% band (' + money(f.cg15) + ' of taxable income in ' + s.year + ') or the net investment income tax threshold, and sell only up to it. Losses harvested along the way raise the limit. What stays unsold keeps its full risk until it moves.</p><p class="src">IRC §1(h), §1411.</p>'; } },
    { id: 'give', t: 'Give shares, not cash', n: function (s) { return money(saleTax({ value: 10000, basis: 1000, longTerm: true, other: s.other, fs: s.fs, state: s.stateCode, year: s.year }).total); }, u: 'of tax never owed when $10,000 of low-cost shares is given instead of sold',
      d: 'Giving to charity anyway? Give long-held shares that have grown. The gain is never taxed, and the deduction is the full market value.',
      more: function (s) { var g = yearFigs(s.year).giving; return '<p>Shares held more than a year and given to a public charity or donor-advised fund are deductible at market value, up to 30% of adjusted gross income, and neither you nor the charity pays tax on the gain. Write the check with the cash you would have given, and the low-cost shares are gone without a sale.</p>' +
        '<p>From 2026, itemized charitable deductions count only above 0.5% of adjusted gross income, and for the top bracket their value is capped at 35 cents on the dollar. Non-itemizers can deduct up to ' + money(g.nonItem.S) + ' (' + money(g.nonItem.MFJ) + ' married) of cash gifts, though not gifts of shares.</p><p class="src">IRC §170(b)(1)(C), §170(e); §170 as amended by P.L. 119-21.</p>'; } },
    { id: 'direct', t: 'Own the index directly', n: function (s) { return money(saleTax({ value: 10000, basis: 0, longTerm: true, other: s.other, fs: s.fs, state: s.stateCode, year: s.year }).total); }, u: 'of tax that $10,000 of harvested losses can cancel against gains',
      d: 'Owning the index stocks yourself lets you harvest losses stock by stock, and keep the market exposure with similar, not identical, swaps.',
      more: function () { return '<p>Direct indexing holds the individual stocks of an index in your own account. Individual stocks fall even in good years, so there are more losses to harvest than in a single fund. It also lets you leave out a stock you already own too much of.</p><p>The trade-offs: higher costs than an index fund, many more trades to track, wash-sale care across every account, and a cost basis that ratchets down over time, so the losses get harder to find.</p><p class="src">IRC §1091; Rev. Rul. 2008-5.</p>'; } }
  ];
  function txt(v, s) { return typeof v === 'function' ? v(s) : v; }
  registerTab({
    id: 'habits', label: 'Everyday habits', beats: ['Everyday habits: keep more of every gain, every year.'],
    draw: function (sec, s) {
      if (!sec.dataset.built) {
        sec.innerHTML = '<div class="eyebrow">Everyday habits</div><h2>Small habits, <em>every year.</em></h2>' +
          '<p class="lead">Before any big decision, the everyday choices keep more of every gain. Each number below uses your inputs and the ' + s.year + ' figures. Click a card for the detail.</p><div class="cards" id="hab-cards"></div>';
        sec.dataset.built = 1;
        var box = sec.querySelector('#hab-cards');
        CARDS.forEach(function (c, i) {
          var b = el('button', { class: 'card', 'data-habit': c.id, 'data-drawer': 1, type: 'button' }, box);
          b.innerHTML = '<span class="cn">' + String(i + 1).padStart(2, '0') + '</span><span class="ct">' + c.t + '</span><span class="hn"></span><span class="hu"></span><span class="cd">' + c.d + '</span>';
          b.addEventListener('click', function (e) { e.stopPropagation(); openDrawer('<div class="eyebrow">Everyday habit ' + (i + 1) + '</div><h3>' + c.t + '</h3>' + c.more(state)); });
        });
      }
      sec.querySelector('.lead').innerHTML = 'Before any big decision, the everyday choices keep more of every gain. Each number below uses your inputs and the ' + s.year + ' figures. Click a card for the detail.';
      CARDS.forEach(function (c) {
        var b = sec.querySelector('[data-habit=' + c.id + ']');
        b.querySelector('.hn').textContent = c.n(s); b.querySelector('.hu').textContent = txt(c.u, s);
      });
    }
  });
})();
