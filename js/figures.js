/* ===================== YEARLY FIGURES =====================
   One block, keyed by tax year. Each year carries its sources and the date it was last checked.
   FIG has the same shape as limits.json in devanaire02/figures (brackets, standard deduction, 0% and 15% gain
   thresholds, charitable floor) plus the annual gift exclusion from figures.json; js/pull.js replaces a year here
   with the published one when that was checked more recently. CG holds the strategy limits (small business stock, Opportunity Zones); newer ones come from strategy-limits.json. */
var FIG = {
  2026: {
    source: 'IRS Rev. Proc. 2025-32; P.L. 119-21',
    lastVerified: '2026-12-17',
    docs: { rp: '2025-32' },
    MFJ: { br: [24800, 100800, 211400, 403550, 512450, 768700], std: 32200, cg0: 98900, cg15: 613700 },
    S: { br: [12400, 50400, 105700, 201775, 256225, 640600], std: 16100, cg0: 49450, cg15: 545500 },
    giving: { nonItem: { MFJ: 2000, S: 1000 }, floor: 0.005 },
    gift: { annual: 19000 }
  },
  2027: {
    source: 'IRS Rev. Proc. 2026-35; P.L. 119-21',
    lastVerified: '2026-12-17',
    docs: { rp: '2026-35' },
    MFJ: { br: [25600, 104050, 218250, 416650, 529100, 793650], std: 33200, cg0: 102100, cg15: 633600 },
    S: { br: [12800, 52025, 109125, 208325, 264550, 661375], std: 16600, cg0: 51050, cg15: 563200 },
    giving: { nonItem: { MFJ: 2000, S: 1000 }, floor: 0.005 },
    gift: { annual: 20000 }
  }
};
var CG = {
  2026: {
    source: 'IRC §1202 as amended by P.L. 119-21 §70431; IRC §1400Z-2 as amended by §70421',
    lastVerified: '2026-12-19',
    qsbs: { cap: 15000000, capOld: 10000000, assets: 75000000, assetsOld: 50000000 },
    oz: { step5: 0.10, step5Rural: 0.30 }
  },
  2027: {
    source: 'IRS Rev. Proc. 2026-35 §3.42 (QSBS cap and gross-assets test); IRC §1400Z-2; Notice 2026-67',
    lastVerified: '2026-12-19',
    qsbs: { cap: 15480000, capOld: 10000000, assets: 77390000, assetsOld: 50000000 },
    oz: { step5: 0.10, step5Rural: 0.30 }
  }
};
/* Set in law and not indexed. State rates: Illinois is the example; California and New York are top rates, for reference. */
var LAW = {
  niit: { rate: 0.038, MFJ: 250000, S: 200000 },
  // q1202: does the state follow the federal small business stock exclusion (IRC §1202)?
  // Illinois decoupled for tax years ending on or after Dec 31, 2026 (35 ILCS 5/203(a)(2)(D-26); IDOR Bulletin FY 2027-01).
  // California does not allow the exclusion (its own §18152.5 was struck down). New York follows the federal figure.
  state: { IL: { rate: 0.0495, name: 'Illinois', q1202: false }, CA: { rate: 0.133, name: 'California (top rate)', ref: true, q1202: false },
           NY: { rate: 0.109, name: 'New York (top rate)', ref: true, q1202: true }, none: { rate: 0, name: 'No state tax', q1202: true } }
};
var RATES = [0.10, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];
/* =========================================================== */

/* ---------- What's timely ----------
   Dated items by year. `text` may be a function of (year, filing status) to read that year's figures.
   Checked Dec 19, 2026. */
var TIMELY = {
  2026: [
    { when: 'December 31, 2026', t: 'Gains put off in Opportunity Zone funds come due',
      text: 'Gains invested in Opportunity Zone funds under the original rules are included in income on December 31, 2026, and taxed on the 2026 return, whether or not the fund is sold. A 2026 investment defers nothing.',
      cite: 'IRC §1400Z-2(b)(1)' },
    { when: 'New for 2026', t: 'Charitable deductions: a floor and a cap',
      text: 'Itemized charitable deductions now count only above 0.5% of adjusted gross income, and for the 37% bracket are worth at most 35 cents on the dollar. Non-itemizers can deduct up to $1,000 ($2,000 married) of cash gifts.',
      cite: 'IRC §170 as amended by P.L. 119-21' },
    { when: 'By December 31', t: 'Year-end trades',
      text: function (y, fs) { var f = FIG[y][fs]; return 'Losses to harvest and gains to take must trade by December 31. In ' + y + ', long-term gains are taxed at 0% up to ' + money(f.cg0) + ' of taxable income and at 15% up to ' + money(f.cg15) + ' (' + (fs === 'MFJ' ? 'married filing jointly' : 'single') + ').'; },
      cite: 'IRC §1(h); Rev. Proc. 2025-32' },
    { when: 'Stock issued after July 4, 2025', t: 'Qualified small business stock: new tiers',
      text: 'Newer stock can exclude 50% of the gain after three years, 75% after four and 100% after five, with a $15 million cap. The first partial exclusions arrive in July 2028.',
      cite: 'IRC §1202 as amended by P.L. 119-21 §70431' }
  ],
  2027: [
    { when: 'From January 1, 2027', t: 'Opportunity Zones, the new rules',
      text: 'Gains invested from 2027 are put off five years, then 10% is excused (30% for rural funds). New zones apply from January 1, 2027 through December 31, 2036. Hold ten years and the fund\'s own growth is free of tax.',
      cite: 'IRC §1400Z-2 as amended by P.L. 119-21 §70421; IRS Notice 2026-67' },
    { when: '2027', t: 'Qualified small business stock cap rises',
      text: 'The per-issuer cap for stock issued after July 4, 2025 rises to $15.48 million, and the gross-assets limit to $77.39 million.',
      cite: 'Rev. Proc. 2026-35 §3.42' },
    { when: '2027', t: 'New gain thresholds',
      text: function (y, fs) { var f = FIG[y][fs]; return 'Long-term gains are taxed at 0% up to ' + money(f.cg0) + ' of taxable income and at 15% up to ' + money(f.cg15) + ' (' + (fs === 'MFJ' ? 'married filing jointly' : 'single') + '). The 3.8% tax still starts at $250,000 ($200,000 single): those thresholds are not indexed.'; },
      cite: 'Rev. Proc. 2026-35; IRC §1411' },
    { when: '2027', t: 'Gifts: a higher annual exclusion',
      text: function (y) { return 'Each person can give up to ' + money(FIG[y].gift.annual) + ' per recipient in ' + y + ' without filing a gift tax return; gifts of appreciated shares carry your cost with them.'; },
      cite: 'Rev. Proc. 2026-35; IRC §2503(b), §1015' }
  ]
};
