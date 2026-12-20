/* Tax estimates for one sale. Estimates only: no AMT, phase-outs or other items on a real return. */
function yearFigs(year) { return FIG[year] || FIG[Math.max.apply(null, Object.keys(FIG).map(Number))]; }
function ordinaryTax(taxable, fs, year) {
  var br = yearFigs(year)[fs].br, t = 0, lo = 0, x = Math.max(0, taxable);
  for (var i = 0; i < RATES.length; i++) {
    var hi = i < br.length ? br[i] : Infinity;
    if (x > lo) t += (Math.min(x, hi) - lo) * RATES[i];
    lo = hi;
  }
  return t;
}
function stateRate(code) { return (LAW.state[code] || LAW.state.none).rate; }
/* Long-term gain stacked on top of ordinary taxable income: how much falls at 0%, 15% and 20%. */
function gainLayers(gain, ordTaxable, fs, year) {
  var f = yearFigs(year)[fs];
  var at0 = Math.min(gain, Math.max(0, f.cg0 - ordTaxable));
  var at15 = Math.min(gain - at0, Math.max(0, f.cg15 - Math.max(ordTaxable, f.cg0)));
  return { at0: at0, at15: at15, at20: gain - at0 - at15 };
}
function niitOn(gain, magiBefore, fs) {
  return LAW.niit.rate * Math.min(gain, Math.max(0, magiBefore + gain - LAW.niit[fs]));
}
function saleTax(o) {
  var gain = Math.max(0, (o.value || 0) - (o.basis || 0)), f = yearFigs(o.year)[o.fs];
  // any standard deduction the other income doesn't use comes off the gain first
  var room = (o.other || 0) - f.std, ord = Math.max(0, room), taxedGain = Math.max(0, gain + Math.min(0, room));
  var layers = { at0: 0, at15: 0, at20: 0 }, fedIncome;
  if (o.longTerm === false) fedIncome = ordinaryTax(ord + taxedGain, o.fs, o.year) - ordinaryTax(ord, o.fs, o.year);
  else { layers = gainLayers(taxedGain, ord, o.fs, o.year); fedIncome = 0.15 * layers.at15 + 0.20 * layers.at20; }
  var niit = gain ? niitOn(gain, o.other || 0, o.fs) : 0, st = stateRate(o.state) * gain, total = fedIncome + niit + st;
  return { gain: gain, fedIncome: fedIncome, niit: niit, fed: fedIncome + niit, state: st, total: total,
           dropPct: o.value > 0 ? total / o.value : 0, layers: layers };
}
function zeroRoom(o) {
  var f = yearFigs(o.year)[o.fs];
  return Math.max(0, f.cg0 - Math.max(0, (o.other || 0) - f.std));
}
/* Employer stock in a 401(k): take the shares out (basis taxed as ordinary income now, the gain at long-term rates
   when sold, IRC §402(e)(4)) or roll everything to an IRA and withdraw it as ordinary income. Plan and IRA
   distributions, NUA included, are not net investment income (Treas. Reg. §1.1411-8). Illinois does not tax
   retirement-plan distributions (35 ILCS 5/203(a)(2)(F)); the later sale gain is taxed here as an ordinary gain. */
function nua(o) {
  var f = yearFigs(o.year)[o.fs], ord = Math.max(0, (o.other || 0) - f.std), gain = Math.max(0, o.value - o.basis);
  var ilFree = o.state === 'IL', r = stateRate(o.state);
  var basisTax = ordinaryTax(ord + o.basis, o.fs, o.year) - ordinaryTax(ord, o.fs, o.year) + (ilFree ? 0 : r * o.basis);
  var l = gainLayers(gain, ord + o.basis, o.fs, o.year);
  var gainTax = 0.15 * l.at15 + 0.20 * l.at20 + r * gain;
  var iraPath = ordinaryTax(ord + o.value, o.fs, o.year) - ordinaryTax(ord, o.fs, o.year) + (ilFree ? 0 : r * o.value);
  return { nuaPath: basisTax + gainTax, basisTax: basisTax, gainTax: gainTax, iraPath: iraPath };
}

// Small business stock: the tax a gain of x avoids under §1202, and the state tax still owed where the state
// does not follow the exclusion. Federal income tax and the 3.8% tax are both excluded (§1411 follows §1202).
function qsbsTax(o, x) {
  var r = saleTax(Object.assign({}, o, { value: o.basis + Math.max(0, x) }));
  var follows = (LAW.state[o.state] || LAW.state.none).q1202;
  return { excluded: r.fed + (follows ? r.state : 0), stateOwed: follows ? 0 : r.state };
}
