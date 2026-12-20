/* ===================== YEARLY FIGURES =====================
   One block, keyed by tax year. Each year carries its sources and the date it was last checked.
   FIG has the same shape as limits.json in devanaire02/figures (brackets, standard deduction, 0% and 15% gain
   thresholds, charitable floor) plus the annual gift exclusion from figures.json; js/pull.js replaces a year here
   with the published one when that was checked more recently. CG holds figures this page keeps itself. */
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
  state: { IL: { rate: 0.0495, name: 'Illinois' }, CA: { rate: 0.133, name: 'California (top rate)', ref: true },
           NY: { rate: 0.109, name: 'New York (top rate)', ref: true }, none: { rate: 0, name: 'No state tax' } }
};
var RATES = [0.10, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];
/* =========================================================== */
