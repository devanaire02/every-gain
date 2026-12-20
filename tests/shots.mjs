// Screenshots of each tab at 1720x1440 into shots/ (not committed), for looking at.
import { launch, sleep } from './cdp.mjs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), only = process.argv[2];
const [W, H] = (process.argv[3] || '1720x1440').split('x').map(Number);
const b = await launch(), p = await b.newPage(); await p.viewport(W, H, 1);
await p.goto('file://' + path.join(here, '..', 'index.html')); await sleep(1500);
for (const id of await p.eval(`TABS.map(t=>t.id)`)) {
  if (only && only !== id) continue;
  await p.eval(`go('${id}');scrollTo(0,0)`); await sleep(1800);
  await p.screenshot(path.join(here, '..', 'shots', `${id}-${W}x${H}.png`), { captureBeyondViewport: true, clip: await p.eval(`({x:0,y:0,width:${W},height:Math.min(document.documentElement.scrollHeight,4000),scale:1})`) });
  console.log(id);
}
await b.close();
