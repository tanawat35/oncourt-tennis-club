// Round 3 end-to-end check: node tests/round3.mjs [url] [outDir]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] || 'http://localhost:3000/', out = process.argv[3] || '/tmp/r3'; mkdirSync(out, { recursive: true });
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const b = await chromium.launch({ args }); let bad = 0; const errs = [];
const ok = (n, c, x = '') => { console.log(c ? 'PASS' : 'FAIL', n, x); if (!c) bad++; };
const open = async (opt, hash = '') => { const c = await b.newContext(opt), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/401/.test(m.text()) && errs.push(m.text())); await p.goto(url + hash); await p.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 60000 }); await p.waitForTimeout(1500); return p; };
const to = async (p, id) => { await p.evaluate((q) => { const e = document.querySelector(q); scrollTo(0, e.getBoundingClientRect().top + scrollY + (e.classList.contains('stage') ? 3 : 0)); }, id); await p.waitForTimeout(1600); };
const shot = (p, n) => p.screenshot({ path: `${out}/${n}.png`, timeout: 200000 });

// 1 desktop: button on the first screen → strings → pick a gap → short form → success → slot taken
{
  const p = await open({ viewport: { width: 1440, height: 900 } });
  await p.click('.cta .btn'); await p.waitForTimeout(3500);
  ok('hero button reaches the timetable', await p.evaluate(() => document.querySelector('#bed').classList.contains('show') && +document.querySelector('#bed').style.opacity > 0.9));
  const box = await p.evaluate(() => { const s = [...document.querySelectorAll('.slot.free')].at(-1), r = s.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, k: [s.dataset.d, s.dataset.c, s.dataset.h] }; });
  await p.mouse.click(box.x, box.y); ok('clicking a gap selects it', await p.locator('.slot.on').count() === 1, box.k.join(' ')); await shot(p, 'desk-pick');
  await p.click('[data-go]'); await p.waitForTimeout(500); await p.click('#quick [type=submit]');
  ok('empty form shows errors', (await p.textContent('#qe-name')).length > 3 && (await p.textContent('#qe-phone')).length > 3);
  await p.fill('#q-name', 'ทดสอบ ระบบ'); await p.fill('#q-phone', '081-234-5678'); await p.click('#quick [type=submit]'); await p.waitForSelector('#modal[open]');
  ok('booking saved with a code', /OC-\w{5}/.test(await p.textContent('#modal .ref'))); await shot(p, 'desk-done'); await p.click('#modal [data-close]'); await p.waitForTimeout(500);
  ok('that gap is now taken', await p.evaluate(([d, c, h]) => document.querySelector(`.slot[data-d="${d}"][data-c="${c}"][data-h="${h}"]`).classList.contains('taken'), box.k));
  await p.focus('#bed [tabindex="0"]'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); ok('arrow keys move in the timetable', await p.evaluate(() => document.activeElement.classList.contains('slot') && +document.activeElement.dataset.i > 10));
  // strings scene
  await to(p, '#strings'); await p.fill('#tension', '63'); ok('tension text changes', /63/.test(await p.textContent('#tension-out'))); await p.click('#drop'); await p.waitForTimeout(350); await shot(p, 'desk-drop');
  // lesson and member through the full form
  await p.evaluate(() => document.querySelector('[data-program="group"]').click()); await p.waitForTimeout(2600);
  ok('course link opens the lesson tab', await p.getAttribute('#tab-lesson', 'aria-selected') === 'true' && await p.isChecked('[name=program][value=group]'));
  await p.locator('[name=date]').nth(2).check({ force: true }); await p.waitForTimeout(500); await p.locator('#bk-times input:not([disabled])').first().check({ force: true });
  await p.fill('#f-name', 'นักเรียน ทดสอบ'); await p.fill('#f-phone', '0898765432'); await shot(p, 'desk-lesson'); await p.click('#booker [type=submit]'); await p.waitForSelector('#modal[open]'); ok('lesson booked', /OC-/.test(await p.textContent('#modal .ref'))); await p.click('#modal [data-close]');
  await p.click('#tab-member'); await p.fill('#f-name', 'สมาชิก ใหม่'); await p.fill('#f-phone', '0611111111'); await p.click('#booker [type=submit]'); await p.waitForSelector('#modal[open]'); ok('member application saved', /OCM-/.test(await p.textContent('#modal .ref'))); await p.click('#modal [data-close]');
  // coach desk
  await p.evaluate(() => { location.hash = '#admin'; }); await p.waitForSelector('#pin'); await p.fill('#pin', '0000'); await p.click('.gate [type=submit]'); await p.waitForTimeout(500); ok('wrong PIN refused', /PIN/.test(await p.textContent('.gate .form-msg')));
  await p.fill('#pin', '2026'); await p.click('.gate [type=submit]'); await p.waitForSelector('.stats'); await shot(p, 'admin'); await p.locator('button[data-s="confirmed"]').first().click(); await p.waitForTimeout(700); ok('coach confirms a booking', await p.locator('.badge.confirmed').count() >= 1);
  await p.click('[data-view=schedule]'); await p.waitForTimeout(200); await shot(p, 'admin-day'); await p.click('[data-view=members]'); await p.locator('button[data-s="active"]').first().click(); await p.waitForTimeout(600);
  await p.click('[data-view=points]'); await p.waitForTimeout(300); ok('points credited', /\d/.test(await p.textContent('.tbl tbody'))); await shot(p, 'admin-points'); await p.click('.adm-top button[data-close]'); await p.waitForTimeout(500);
  await to(p, '#points'); await p.fill('#pts-phone', '0611111111'); await p.click('#pts-form button'); await p.waitForTimeout(700); ok('member sees 50 points', (await p.textContent('.pts-big')) === '50'); await shot(p, 'desk-points');
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1200); await p.click('#lang'); await p.waitForTimeout(1200); ok('English toggle', /only indoor court/.test(await p.textContent('.lead')) && await p.evaluate(() => document.documentElement.lang) === 'en'); await shot(p, 'desk-en'); await to(p, '#times'); await shot(p, 'desk-en-times');
  await p.context().close();
}
// 2 every size: nothing wider than the screen, buttons inside, text not cut
for (const [w, h] of [[360, 640], [390, 844], [768, 1024], [1024, 768], [1280, 720], [1366, 650], [1920, 1080]]) {
  const m = w < 1000, p = await open({ viewport: { width: w, height: h }, hasTouch: m, isMobile: m });
  await shot(p, `s${w}-0`); await to(p, '#times'); await shot(p, `s${w}-1`);
  const r = await p.evaluate(() => { const c = [...document.querySelectorAll('.slot')].map((e) => e.getBoundingClientRect()); return { over: document.documentElement.scrollWidth - innerWidth, minW: Math.round(Math.min(...c.map((x) => x.width))), minH: Math.round(Math.min(...c.map((x) => x.height))), out: c.filter((x) => x.left < 0 || x.right > innerWidth || x.top < 0 || x.bottom > innerHeight).length, bed: document.documentElement.dataset.bed }; });
  ok(`size ${w}×${h}`, r.over <= 0 && r.out === 0 && r.minH >= 28, JSON.stringify(r));
  if (m) { const s = p.locator('.slot.free').first(); await s.tap(); await p.tap('[data-go]'); await p.waitForTimeout(500); ok(`tap booking opens ${w}`, await p.locator('#quick[open]').count() === 1); await shot(p, `s${w}-form`); await p.tap('#quick [data-close]'); await p.waitForTimeout(300); }
  await to(p, '#strings'); await shot(p, `s${w}-2`); await to(p, '#contact'); await shot(p, `s${w}-3`);
  if (w < 860) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(600); await p.click('#menu'); await p.waitForTimeout(400); await p.click('#links a[href="#coach"]'); await p.waitForTimeout(2500); ok(`menu closes and travels ${w}`, !(await p.evaluate(() => document.querySelector('#links').classList.contains('open'))) && await p.evaluate(() => scrollY > 1000)); }
  await p.context().close();
}
// 3 reduced motion and 4 no WebGL
{ const p = await open({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); await to(p, '#times'); await p.locator('.slot.free').first().click(); ok('reduced motion: booking works', await p.locator('.slot.on').count() === 1); await shot(p, 'reduced'); await p.context().close(); }
await b.close();
{ const b2 = await chromium.launch({ args: ['--disable-gpu', '--disable-3d-apis', '--disable-software-rasterizer'] }); for (const [w, h] of [[1440, 900], [390, 844]]) { const p = await b2.newPage({ viewport: { width: w, height: h } }); await p.goto(url); await p.waitForFunction(() => document.documentElement.classList.contains('ready')); await p.waitForTimeout(800); const none = await p.evaluate(() => document.documentElement.classList.contains('no-gl')); await shot(p, `nogl-${w}-0`); await to(p, '#times'); await p.locator('.slot.free').first().click(); ok(`no WebGL ${w}: still picture and booking`, none && await p.locator('.slot.on').count() === 1); await shot(p, `nogl-${w}-1`); await p.close(); } await b2.close(); }
// 5 files that fail to arrive must not leave the visitor on the loading screen
const b5 = await chromium.launch({ args });
for (const [name, re] of [['one font fails', /bai-jamjuree-latin-600/], ['all fonts fail', /woff2/], ['floor light fails', /floor-light/]]) {
  const c = await b5.newContext({ viewport: { width: 1366, height: 768 } }), p = await c.newPage(); await p.route(re, (r) => r.fulfill({ status: 503 })); await p.goto(url);
  const opened = await p.waitForFunction(() => document.documentElement.classList.contains('ready') && getComputedStyle(document.querySelector('#loader')).opacity < 0.1, null, { timeout: 25000 }).then(() => true, () => false);
  ok(`opens when ${name}`, opened); await p.waitForTimeout(1500); await shot(p, 'fail-' + name.replace(/ /g, '-')); await c.close();
}
await b5.close();
ok('console clean', errs.length === 0, [...new Set(errs)].slice(0, 4).join(' | ')); console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0);
