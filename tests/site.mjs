// Opens the page (a local file or the published link) and checks it at the sizes it's shown at:
// no script errors, no "NaN", no labels cut off, every tab, every Present step, and which sites it asked for.
// usage: node tests/site.mjs [file-or-url] [--block-figures]
import { launch, sleep } from './cdp.mjs';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), block = args.includes('--block-figures');
const target = args.find(a => !a.startsWith('--')) || path.join(here, '..', 'index.html');
const url = /^https?:/.test(target) ? target : 'file://' + path.resolve(target);
const SIZES = args.includes('--quick') ? [[1720, 1440, 1]] : [[1720, 1440, 1], [1920, 1080, 1], [1366, 768, 1], [1720, 1440, 1.5]];
const b = await launch(), p = await b.newPage();
await p.send('Emulation.setFocusEmulationEnabled', { enabled: true }); // key presses reach the page as in a focused window
if (block) {
  await p.send('Fetch.enable', { patterns: [{ urlPattern: '*figures.json*' }, { urlPattern: '*limits.json*' }] });
  p.on('Fetch.requestPaused', e => p.send('Fetch.failRequest', { requestId: e.requestId, errorReason: 'BlockedByClient' }));
}
let bad = 0; const fail = (...m) => { bad++; console.log(...m); };
for (const [W, H, z] of SIZES) {
  await p.viewport(Math.round(W / z), Math.round(H / z), z);
  await p.goto(url); await sleep(1500);
  const at = `${W}x${H} at ${z * 100}%`;
  const tabs = await p.eval(`TABS.map(t=>t.id)`);
  for (const id of tabs) {
    await p.eval(`go('${id}')`); await sleep(400);
    const r = await p.eval(`(()=>{const sec=document.querySelector('#tab-${id}');if(!sec||!sec.classList.contains('on'))return 'not shown';
      if(/NaN|undefined/.test(document.body.innerText))return 'NaN/undefined on page';
      const st=sec.getBoundingClientRect();const out=[...sec.querySelectorAll('svg text')].map(t=>({s:t.textContent,r:t.getBoundingClientRect()})).filter(o=>o.r.width&&(o.r.right>st.right+3||o.r.left<st.left-3)).map(o=>'cut off: '+o.s);
      return out.slice(0,3).join('; ')})()`);
    if (r) fail(at, id, r);
  }
  // the top row matches the A.A.I. hub (4.6 of its own units tall); the tabs sit on one row of their own below it
  const top = await p.eval(`(() => { const hu = Math.min(24, Math.max(13, Math.min(innerWidth / 100, innerHeight * 1.36 / 100))), h = document.getElementById('home').getBoundingClientRect(),
    b = [...document.querySelectorAll('#tabs button')].map(e => e.getBoundingClientRect()).filter(r => r.width), t = document.querySelector('.top .tools').getBoundingClientRect();
    return { row: Math.round(h.height / hu * 100) / 100, lines: new Set(b.map(r => Math.round(r.top))).size, toolsUp: t.bottom <= h.bottom + 1 }; })()`);
  if (Math.abs(top.row - 4.6) > .05 || top.lines > 1 || !top.toolsUp) fail(at, 'top bar: ' + JSON.stringify(top));
  await p.eval(`go('decision')`); await sleep(400);
  const clash = await p.eval(`(()=>{const L=document.querySelectorAll('#dec-stage [data-label]');if(L.length<10)return 'no tagged labels found';const x=+document.querySelector('#dec-stage svg').dataset.chartLeft;return [...document.querySelectorAll('#dec-stage [data-label]')].filter(t=>t.getBoundingClientRect().right-document.querySelector('#dec-stage svg').getBoundingClientRect().left>x-6).map(t=>t.textContent).join('; ')})()`);
  if (clash) fail(at, 'labels run into the bars:', clash);
  // Present: step through to the last step, then out
  await p.eval(`go(TABS[0].id);scrollTo(0,0)`); await p.clickSel('#btn-present'); await sleep(400);
  await p.key(' '); await sleep(900); // Space steps forward and must not press the Present button again
  if (!(await p.eval(`state.present`))) fail(at, 'Space left Present');
  await p.key('ArrowLeft'); await sleep(900);
  const n = await p.eval(`presentBeats().length`);
  for (let i = 1; i < n; i++) { await p.key('ArrowRight'); await sleep(900); }
  const reached = await p.eval(`state.beat`);
  if (reached !== n - 1) fail(at, `Present stopped at step ${reached + 1} of ${n}`);
  await p.key('Escape'); await sleep(200);
  if (await p.eval(`state.present`)) fail(at, 'Esc did not leave Present');
}
// The decision tab, Illinois example: $4M, $400K basis, $300K other income, married, 2026
await p.eval(`go('decision')`); await sleep(500);
const dec = await p.eval(`document.querySelector('#tab-decision').innerText+' '+document.querySelector('#panel').innerText`);
for (const want of ['$1.02M', '25%', '$949K', '$759K', 'Pay it, wisely', 'Spread it', 'Defer it', 'Give it', 'Hold it'])
  if (!dec.includes(want)) fail('decision tab is missing', want);
if (await p.eval(`getComputedStyle(document.querySelector('#capbar')).display!=='none'`)) fail('caption bar shows outside Present');
// review fixes: harvested-loss value at the top of the stack; 0%-band message; family gifts get no deduction; 2026 OZ window
await p.eval(`go('stock')`); await sleep(400);
await p.clickSel('#tab-stock [data-dot="0"]'); await sleep(400);
const harv = await p.eval(`document.querySelector('#tab-stock').innerText`);
if (!/\$28\.75K|\$28,750|\$29K/.test(harv)) fail('harvested-loss value is not the top-of-stack $28,750 per $100,000');
if (/Give it[\s\S]{0,200}plus a deduction\./.test(dec)) fail('Give it says every gift earns a deduction');
const low = await p.eval(`(()=>{const o={...state};Object.assign(state,{value:50000,basis:10000,other:0,fs:'S',stateCode:'none'});renderPanel();const t=document.querySelector('#panel').innerText;Object.assign(state,o);renderPanel();return t})()`);
if (/worth no more than you paid/.test(low)) fail('panel calls a $40K gain "worth no more than you paid"');
await p.clickSel('#tab-stock [data-dot="3"]'); await sleep(400);
const qs = await p.eval(`document.querySelector('#tab-stock').innerText`);
if (!/\$840K/.test(qs) || !/Illinois[^.]*\$178K/.test(qs)) fail('QSBS figure still counts Illinois tax as excluded');
await p.eval(`go('endings')`); await sleep(300);
if (await p.eval(`/Illinois follows the federal exclusion/.test(stratDrawer(STRATS.find(s=>s.id==='qsbs')))`)) fail('QSBS card says Illinois follows the federal exclusion');
await p.eval(`go('stock')`); await sleep(300);
await p.clickSel('#tab-stock [data-dot="5"]'); await sleep(400);
const oz = await p.eval(`(()=>{const y=state.year;state.year=2026;render();const t=document.querySelector('#tab-stock').innerText;state.year=y;render();return t})()`);
if (/old rules end December 31, 2026\. The new rules start with 2027 investments\.$/m.test(oz) || !/180 days/.test(oz)) fail('2026 Opportunity Zone text omits the 2027 window');
if (await p.eval(`/CMS|SSA|Medicare/.test(document.querySelector('#foot-src').textContent)`)) fail('footer names sources this page does not use');
// Everyday habits: 0% room with $100,000 of other income, married, 2026
await p.eval(`(()=>{const o=document.querySelector('#in-other');o.value='100,000';o.dispatchEvent(new Event('input',{bubbles:true}));go('habits')})()`); await sleep(500);
const zr = await p.eval(`(document.querySelector('[data-habit=zero] .hn')||{}).textContent`);
if (zr !== '$31,100') fail('0% room card shows', zr, 'not $31,100');
const ncards = await p.eval(`document.querySelectorAll('#tab-habits [data-habit]').length`);
if (ncards < 10) fail('habits tab has', ncards, 'cards');
await p.eval(`document.querySelector('[data-habit=muni]').click()`); await sleep(600);
if (!(await p.eval(`!document.querySelector('#drawer').hidden && /Pub-101|Publication 101/.test(document.querySelector('#drawer').innerText)`))) fail('muni card drawer missing or unsourced');
const bx = await p.eval(`(()=>{const r=document.querySelector('#foot-src').getBoundingClientRect();return [r.left+20,r.top+r.height/2]})()`); await p.click(bx[0], bx[1]); await sleep(600);
if (!(await p.eval(`document.querySelector('#drawer').hidden`))) fail('a click outside did not close the drawer');
await p.eval(`(()=>{const o=document.querySelector('#in-other');o.value='300,000';o.dispatchEvent(new Event('input',{bubbles:true}))})()`);
// Five endings: "Defer it" shows the exchange fund; its drawer opens and closes on a real outside click
await p.eval(`go('endings');scrollTo(0,0)`); await sleep(500);
await p.clickSel('[data-ending=defer]'); await sleep(700);
if (!(await p.eval(`!!document.querySelector('#end-cards [data-strat=xfund]')`))) fail('Defer it does not show the exchange fund');
await p.eval(`document.querySelector('[data-strat=xfund]').scrollIntoView({block:'center'})`); await sleep(300);
await p.clickSel('[data-strat=xfund]'); await sleep(700);
if (!(await p.eval(`!document.querySelector('#drawer').hidden && /721/.test(document.querySelector('#drawer').innerText)`))) fail('exchange fund drawer missing its source');
const bx2 = await p.eval(`(()=>{const r=document.querySelector('#foot-src').getBoundingClientRect();return [r.left+20,r.top+r.height/2]})()`);
await p.eval(`scrollTo(0,0)`); await sleep(200); await p.click(bx2[0], bx2[1]); await sleep(700);
if (!(await p.eval(`document.querySelector('#drawer').hidden`))) fail('exchange fund drawer did not close on an outside click');
// The A.A.I. logo and name go back to this tool's start: first tab, top, Present off, inputs kept
await p.eval(`go('stock');scrollTo(0,600)`); await sleep(400); await p.clickSel('#btn-present'); await sleep(500);
await p.eval(`(()=>{const o=document.querySelector('#in-other');o.value='123,456';o.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(200);
const hb = await p.eval(`(()=>{const h=document.querySelector('#home');if(!h)return null;h.scrollIntoView({block:'nearest'});const r=h.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);
if (!hb) fail('no #home control in the header'); else {
  await p.click(hb[0], hb[1]); await sleep(900);
  const st = await p.eval(`({present:state.present,tab:state.tab,first:TABS[0].id,y:scrollY,other:document.querySelector('#in-other').value,tag:document.querySelector('#home').tagName,label:document.querySelector('#home').getAttribute('aria-label'),cur:getComputedStyle(document.querySelector('#home')).cursor})`);
  if (st.present) fail('logo click did not leave Present');
  if (st.tab !== st.first) fail('logo click went to', st.tab);
  if (st.y > 2) fail('logo click did not scroll to the top');
  if (st.other !== '123,456') fail('logo click reset the inputs:', st.other);
  if (st.tag !== 'BUTTON' && st.tag !== 'A') fail('home control is not a button or link');
  if (!/start/i.test(st.label || '')) fail('home control has no clear label');
  if (st.cur !== 'pointer') fail('home control cursor is', st.cur);
}
await p.eval(`(()=>{const o=document.querySelector('#in-other');o.value='300,000';o.dispatchEvent(new Event('input',{bubbles:true}))})()`);
// One stock: staged over 5 years costs no more than one year; NUA beats the IRA path at $1M / $100K
await p.eval(`go('stock')`); await sleep(500);
await p.eval(`(()=>{const r=document.querySelector('#stg-years');r.value=5;r.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(300);
const stg = await p.eval(`JSON.stringify([+document.querySelector('#stg-out').dataset.total,+document.querySelector('#stg-out').dataset.one])`);
const [st5, st1] = JSON.parse(stg); if (!(st5 > 0 && st5 <= st1)) fail('staged 5 years', st5, 'vs one year', st1);
await p.eval(`(()=>{for(const [id,v] of [['#nua-value','1,000,000'],['#nua-basis','100,000']]){const e=document.querySelector(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}})()`); await sleep(300);
const nu = await p.eval(`JSON.stringify([+document.querySelector('#nua-out').dataset.nua,+document.querySelector('#nua-out').dataset.ira])`);
const [nN, nI] = JSON.parse(nu); if (!(nN > 0 && nN < nI)) fail('NUA path', nN, 'not below IRA path', nI);
// What's timely: 2026 vs 2027 lists and the 0% threshold; Side by side filters
await p.eval(`go('timely')`); await sleep(400);
const t26 = await p.eval(`document.querySelector('#tab-timely').innerText`);
await p.eval(`document.querySelector('#years [data-year="2027"]').click()`); await sleep(400);
const t27 = await p.eval(`document.querySelector('#tab-timely').innerText`);
if (!t26.includes('$98,900') || !t27.includes('$102,100') || t26 === t27) fail('timely list does not follow the year switch');
await p.eval(`document.querySelector('#years [data-year="2026"]').click()`); await sleep(300);
await p.eval(`go('compare')`); await sleep(400);
const allRows = await p.eval(`document.querySelectorAll('#cmp-table tbody tr[data-strat]').length`);
await p.eval(`document.querySelector('[data-chip=give]').click()`); await sleep(300);
const giveRows = await p.eval(`[...document.querySelectorAll('#cmp-table tbody tr[data-strat]')].filter(r=>!r.hidden).length`);
if (!(allRows >= 18 && giveRows > 0 && giveRows < allRows)) fail('compare filter: all', allRows, 'give', giveRows);
await p.eval(`document.querySelector('[data-chip=all]').click()`);
// typed amounts
const nums = await p.eval(`JSON.stringify([num('$4,000,000'),num('abc'),num(''),num(' 1,250 ')])`);
if (nums !== '[4000000,0,0,1250]') fail('num():', nums);
await p.eval(`(()=>{const v=document.querySelector('#in-value');v.value='';v.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(300);
if (await p.eval(`/NaN|undefined|Infinity/.test(document.body.innerText)`)) fail('an empty value shows NaN/Infinity');
// Print: every tab drawn, one or more pages each, landscape
await p.viewport(1720, 1440, 1); await p.goto(url); await sleep(1200);
await p.eval(`window.dispatchEvent(new Event('beforeprint'))`); await sleep(800);
const pdf = await p.pdf(path.join(here, '..', 'shots', 'print.pdf'), { landscape: true });
const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
if (pages < 6) fail('print has', pages, 'pages');
const blank = await p.eval(`TABS.filter(t=>!document.querySelector('#tab-'+t.id).innerText.trim()).map(t=>t.id).join(',')`);
if (blank) fail('tabs empty in print:', blank);
console.log('print pages:', pages);
await p.eval(`window.dispatchEvent(new Event('afterprint'))`);
console.log('figures:', await p.eval(`Object.entries(FIG).map(([y,v])=>y+' '+v.lastVerified).join(', ')+' · showing '+state.year`));
console.log(bad ? bad + ' problems' : 'every tab and Present step checks out');
console.log(p.errors.length ? 'ERRORS:\n' + [...new Set(p.errors)].join('\n') : 'no errors');
console.log('asked for:', [...new Set(p.requests.filter(u => !/^(data|file):/.test(u)).map(u => u.split('/').slice(0, 3).join('/')))].join('  ') || 'nothing outside the page');
await p.close(); await b.close();
process.exit(bad || p.errors.length ? 1 : 0);
