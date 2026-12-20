# Every Gain Has an Ending

A.A.I. Research Intelligence · capital gains, concentrated stock and tax-efficient investing.

One page with six tabs that replaces the two older guides (`Concentrated_Stock_Strategy_Guide.html` and
`taxstrategies1.html`, both left as they were):

| Tab | What it shows |
| --- | --- |
| The decision | Your position (cost and gain) and the five ways a gain can end, on one time axis: bar height is the tax, position is the year it comes due. Then the volatility-drag picture: the same average return, compounded at different volatility. |
| Everyday habits | Twelve cards, each with one live number from your inputs and the year's figures; click for detail and sources. |
| Five endings | 20 strategies grouped by ending, each with a tax timeline and five trade-off meters (our judgment), plus pointers and a "left out, and why" list. |
| One stock | The milestones that change the tax (a year and a day … a lifetime), selling in stages, insider rules, and an NUA calculator. |
| Side by side | Every strategy in one table, banded by ending, with filters. |
| What's timely | Dated items for the selected year, and links to the related tools. |

The right panel holds the inputs (value, cost, other income, state, holding period); the top bar holds the year
(2026 / 2027) and filing status. Present (→ / Space / Page Down forward, ← / Page Up back, F full view, Esc out)
steps through The decision, Five endings and One stock. Printing draws every tab, landscape.

## Files

- `index.html`, `css/site.css`, `css/fonts.css` (Newsreader and Archivo, embedded)
- `js/figures.js`: the yearly figures (`FIG`, keyed by year, each with `source` and `lastVerified`), the
  QSBS and Opportunity Zone figures (`CG`), fixed law (`LAW`) and the What's timely list (`TIMELY`).
- `js/tax.js`: the tax engine (`saleTax`, `zeroRoom`, `nua`, `ordinaryTax`).
- `js/pull.js`: reads newer figures from the shared figures site.
- `js/app.js`: panel, tabs, year switch, Sources drawer, Present, print.
- `js/strategies.js`: the strategies, pointers and left-out list.
- `js/tab-*.js`: one file per tab.

## Figures and the December update

On opening, the page reads `limits.json` (brackets, deductions, gain thresholds, giving rules) and
`figures.json` (annual gift exclusion) and `strategy-limits.json` (small business stock caps, Opportunity Zone
step-ups) from `devanaire02.github.io/figures/`, falling back to
`raw.githubusercontent.com`. A published year replaces the built-in one only if it was checked at least as
recently; a new year joins the year switch. Anything that fails the shape checks is ignored. The last good copy
is kept in the browser, and the built-in figures are used if the files can't be reached. The December figures
task updates those files each year, so this page needs no edit for new brackets. The December task updates
`strategy-limits.json` too (built-in copy in `js/figures.js`). Only the What's timely list in `js/figures.js` is
updated by hand.

Tax figures are estimates for illustration: federal brackets, 0/15/20% gain rates, the 3.8% net investment income
tax and a flat state rate (Illinois 4.95%; California and New York top rates as reference points).

## Tests

```bash
node --test tests/
```

```bash
node tests/site.mjs
```

```bash
node tests/site.mjs --block-figures
```

`site.mjs` opens the page in headless Chrome at 1720×1440, 1920×1080, 1366×768 and 1720×1440 at 150%, and checks
every tab, every Present step, the drawers, the key numbers and the print view; `--quick` checks one size;
`--block-figures` blocks the figures files to confirm the built-in figures load. `node tests/shots.mjs` saves
screenshots to `shots/`.

Educational illustration · Not tax or investment advice · 2026
