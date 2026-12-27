// node tools/bake/bake.mjs  (dev server must run on :5173) → src/assets/floor-light.webp
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 800, height: 600 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await p.goto('http://localhost:5173/tools/bake/index.html?p=' + (process.argv[2] || 220));
await p.waitForFunction(() => document.title === 'done', null, { timeout: 1200000 });
console.log('open light', await p.evaluate(() => document.body.dataset.open));
const d = await p.evaluate(() => document.getElementById('c').toDataURL('image/webp', 0.9));
writeFileSync('src/assets/floor-light.webp', Buffer.from(d.split(',')[1], 'base64')); await b.close();
