import './styles.css';
import gsap from 'gsap';
import Lenis from 'lenis';
import { CLUB, PROGRAMS, PLANS, I18N, M, FILMS, GALLERY, ACHIEVEMENTS, REWARDS, TIERS } from './content.js';
import { connectStore, normPhone } from './store.js';
import { createScene } from './scene.js';
import { createTimetable } from './timetable.js';
import { toggleSound, playPluck, playHit } from './sound.js';
import { createFx, createTrackString } from './fx.js';
import { createBooker } from './booking.js';
import { createAdmin } from './admin.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => Number(n).toLocaleString('en-US');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 860px), (pointer: coarse)').matches;
document.documentElement.classList.add('js');

let lang = 'th', soundOn = false, scene = null, times = null, booker, admin, lenis = null;
try { lang = localStorage.getItem('oncourt:lang') === 'en' ? 'en' : 'th'; } catch {}
const getLang = () => lang;
const get = (path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), I18N[lang]);

// ── words
function applyLang() {
  const t = I18N[lang];
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach((el) => { const v = get(el.dataset.i18n); if (typeof v === 'string') el.innerHTML = v; });
  $('#lang').textContent = lang === 'th' ? 'EN' : 'ไทย'; $('#lang').setAttribute('aria-label', lang === 'th' ? 'Switch to English' : 'เปลี่ยนเป็นภาษาไทย');
  $('#menu').textContent = $('#links').classList.contains('open') ? t.nav.close : t.nav.menu;
  $$('.sound').forEach((b) => { b.textContent = soundOn ? t.hero.soundOff : t.hero.soundOn; b.setAttribute('aria-pressed', String(soundOn)); });

  $('#coach-points').innerHTML = t.coach.points.map((p) => `<li>${esc(p)}</li>`).join('');
  $('#films').innerHTML = FILMS.map((f) => `<figure class="${f.wide ? 'wide' : ''}"><video muted loop playsinline preload="none" poster="${M(f.src + '.webp')}" aria-label="${esc(f[lang])}"><source src="${M(f.src + '.mp4')}" type="video/mp4"></video><figcaption>${esc(f[lang])}</figcaption></figure>`).join('');
  $('#program-rows').innerHTML = PROGRAMS.map((p) => `<article class="prow">
      <img src="${M(p.img)}" alt="" loading="lazy" width="160" height="120">
      <div><h3 class="h3">${esc(p[lang].name)}</h3><p>${esc(p[lang].desc)}</p></div>
      <p class="who">${esc(p[lang].tag)}<br>${p.hours} ${esc(t.programs.hours)}</p>
      <p class="price"><b>${money(p.price)}</b> ${esc(t.programs.unit[p.unit])}</p>
      <a class="lnk" href="#book" data-book="lesson" data-program="${p.id}">${esc(t.programs.book)}</a>
    </article>`).join('');
  $('#plans').innerHTML = PLANS.map((p) => `<article class="plan"><h3 class="h3" lang="en">${esc(p[lang].name)}</h3>
      <p class="price"><b>${p.price ? money(p.price) : lang === 'th' ? 'ฟรี' : 'Free'}</b> ${p.price ? esc((lang === 'th' ? 'บาท' : 'THB ') + p[lang].note) : ''}</p>
      <ul class="plain">${p[lang].perks.map((k) => `<li>${esc(k)}</li>`).join('')}</ul>
      <a class="lnk" href="#book" data-book="member" data-plan="${p.id}">${esc(t.member.join)} ${esc(p[lang].name)}</a></article>`).join('');
  $('#faq-list').innerHTML = t.faq.items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
  $('#fame-athlete').textContent = ACHIEVEMENTS.athlete[lang];
  $('#fame-results').innerHTML = ACHIEVEMENTS.results.map((r) => `<li><b>${esc(r[lang].t)}</b><span>${esc(r[lang].e)}</span></li>`).join('');
  $('#fame-photos').innerHTML = ACHIEVEMENTS.photos.slice(0, 3).map((f, i) => `<button type="button" class="fp${i}" data-lightbox="${M(f)}" data-cap="${esc(ACHIEVEMENTS.athlete[lang])}"><img src="${M(f)}" alt="${esc([ACHIEVEMENTS.athlete[lang], t.fame.title].join(' '))}" loading="lazy"></button>`).join('');
  $('#pts-how').innerHTML = t.points.how.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('');
  $('#rewards').innerHTML = REWARDS.map((r) => `<li><span>${esc(r[lang])}</span><b>${r.pts} ${esc(t.points.pts)}</b></li>`).join('');
  $('#gallery-grid').innerHTML = GALLERY.map((g) => `<button type="button" data-lightbox="${M(g.f)}" data-cap="${esc(g[lang])}"><img src="${M(g.f)}" alt="${esc(g[lang])}" loading="lazy" height="420"></button>`).join('');
  $('#pts-result').innerHTML = '';
  const c = [[CLUB.links.maps, t.contact.map], [CLUB.links.facebook, 'Facebook'], [CLUB.links.instagram, `Instagram ${CLUB.handle}`]];
  if (CLUB.links.line) c.unshift([CLUB.links.line, 'LINE']);
  $('#contact-row').innerHTML = c.map(([h, k]) => `<a class="lnk" href="${esc(h)}" target="_blank" rel="noopener">${esc(k)}</a>`).join('');
  $('#year').textContent = new Date().getFullYear();
  document.title = lang === 'th' ? 'On Court อุตรดิตถ์ | จองคอร์ตเทนนิสในร่ม เรียนกับโค้ชมาร์ค' : 'On Court Uttaradit | Indoor tennis court and lessons';
  sayTension();
  scene?.setHeadline(['ON', 'COURT', 'TENNIS CLUB']); times?.render(); booker?.render(); watchVideos();
}

function sayTension() {
  const v = +$('#tension').value, t = I18N[lang].strings;
  $('#tension-out').textContent = `${v} ${t.unit}`; const m = v < 51 ? t.soft : v < 58 ? t.mid : t.hard;
  if ($('#tension-say').textContent !== m) $('#tension-say').textContent = m;
}

// ── menu and in-page links
function go(id, after) {
  const el = $(id); if (!el) return;
  // stages rest on the frame where the camera has arrived
  const y = el.getBoundingClientRect().top + scrollY + (el.classList.contains('stage') ? 2 : 0);
  if (lenis) lenis.scrollTo(y, { duration: Math.min(1.8, 0.7 + Math.abs(y - scrollY) / 6000), force: true, onComplete: after }); else { scrollTo(0, y); after?.(); }
}
function initNav() {
  const nav = $('#nav'), links = $('#links'), menu = $('#menu');
  const toggle = (open) => { links.classList.toggle('open', open); document.documentElement.classList.toggle('menu-open', open); menu.setAttribute('aria-expanded', String(open)); menu.textContent = I18N[lang].nav[open ? 'close' : 'menu']; open ? lenis?.stop() : lenis?.start(); };
  menu.addEventListener('click', () => toggle(!links.classList.contains('open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && links.classList.contains('open')) { toggle(false); menu.focus(); } });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href'); if (id === '#admin' || id.length < 2 || !$(id)) return;
    e.preventDefault(); if (links.classList.contains('open')) toggle(false);
    if (a.dataset.book) booker?.setTab(a.dataset.book, { program: a.dataset.program, plan: a.dataset.plan });
    history.replaceState(null, '', id === '#hero' ? location.pathname + location.search : id);
    go(id, () => { if (id === '#book') $('#booker .tab[aria-selected="true"]')?.focus({ preventScroll: true }); else if (id === '#times') $('#bed [tabindex="0"]')?.focus({ preventScroll: true }); });
  });
  let last = scrollY;
  return (y, story) => { const dy = y - last; if (Math.abs(dy) > 6 || y < 40) { nav.classList.toggle('away', dy > 0 && y > innerHeight * 0.25); last = y; } nav.classList.toggle('filled', y > innerHeight * 0.6); if (story > 0.6 && story < 1.35) nav.classList.add('away'); };
}

// ── scroll position → camera
function initStory() {
  const secs = $$('[data-stop]'), solids = $$('.solid'), hero = $('.hero'), sides = [$('.times .side'), $('.strings .side')]; let ranges = [];
  const measure = () => {
    ranges = secs.map((el) => { const top = el.offsetTop; if (el.id === 'hero') return [0, 0]; return el.classList.contains('stage') ? [top, top + el.offsetHeight - innerHeight] : [top - innerHeight * 0.4, 1e9]; });
  };
  measure(); addEventListener('resize', measure); new ResizeObserver(measure).observe(document.body);
  return (y) => {
    let s = ranges.length - 1;
    for (let i = 0; i < ranges.length; i++) {
      const [a, b] = ranges[i], n = ranges[i + 1]?.[0];
      if (y <= b) { s = i; if (y < a) s = i; break; }
      if (n !== undefined && y < n) { s = i + (y - b) / (n - b); break; }
    }
    if (reduced) s = Math.round(s);
    scene?.setStory(s);
    // words appear only when the camera has arrived, so they never slide across the racquet
    if (scene) sides.forEach((el, i) => { const d = Math.abs(s - 1 - i), a = Math.min(1, Math.max(0, (0.16 - d) / 0.1)); el.style.opacity = a.toFixed(3); el.style.pointerEvents = a > 0.5 ? '' : 'none'; });
    hero.style.setProperty('--gone', Math.min(1, y / (innerHeight * 0.35)).toFixed(3));
    const covered = solids.some((el) => { const r = el.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; });
    scene?.setVisible(!covered && $('#admin').hidden);
    return s;
  };
}

function placeHero() {
  if (!scene) return;
  const r = document.documentElement.style, a = scene.heroPoint(-6.96, -0.6), y = scene.heroPoint(-6.96, 0.12), p = scene.heroPoint(0.57, 5.38);
  r.setProperty('--cta-x', Math.max(24, Math.round(a[0])) + 'px'); r.setProperty('--cta-y', Math.round(y[1]) + 'px'); r.setProperty('--cta-px', Math.max(18, Math.round(p[0])) + 'px'); r.setProperty('--cta-py', Math.round(p[1]) + 'px');
}

// ── lightbox
function initLightbox() {
  const lb = $('#lightbox'), img = $('img', lb), cap = $('.lb-cap', lb);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lightbox]');
    if (!b) return;
    img.src = b.dataset.lightbox; img.alt = b.dataset.cap || ''; cap.textContent = b.dataset.cap || '';
    lb.showModal?.();
  });
  $('.lb-close', lb).addEventListener('click', () => lb.close());
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
}

// ── videos play only while visible
let vio;
function watchVideos() {
  vio ||= new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => { if (isIntersecting && !reduced) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); }), { threshold: 0.35 });
  vio.disconnect(); $$('#films video').forEach((v) => { if (reduced) v.controls = true; vio.observe(v); });
}

// ── points lookup
let store;
function tierName(id) { return TIERS.find((t) => t.id === id)?.name || id; }
function initPoints() {
  $('#pts-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = I18N[lang].points, box = $('#pts-result');
    const phone = normPhone($('#pts-phone').value);
    if (!/^0\d{8,9}$/.test(phone)) { box.innerHTML = `<p class="form-msg">${esc(I18N[lang].book.phoneBad)}</p>`; return; }
    box.innerHTML = `<p class="fine">…</p>`;
    let p;
    try { p = await store.getPoints(phone); } catch (err) { box.innerHTML = `<p class="form-msg">${esc(err.message)}</p>`; return; }
    if (!p.history.length) { box.innerHTML = `<p class="body" style="margin:18px 0 0">${esc(t.empty)}</p>`; return; }
    const nt = p.next, cur = TIERS.find((x) => x.id === p.tier);
    const pct = nt ? Math.round(((p.lifetime - cur.min) / (nt.min - cur.min)) * 100) : 100;
    box.innerHTML = `<div class="pts-card">
        <div><small>${esc(t.balance)}</small><b class="pts-big" lang="en">${money(p.balance)}</b></div>
        <div class="pts-tier"><small>${esc(t.tier)}</small><span class="tier" lang="en">${esc(tierName(p.tier))}</span></div>
      </div>
      <div class="tier-bar"><i style="width:${pct}%"></i></div>
      <p class="fine">${esc(t.lifetime)} ${money(p.lifetime)} · ${esc(nt ? t.next.replace('{n}', money(nt.min - p.lifetime)).replace('{t}', nt.name) : t.maxTier)}</p>
      <ul class="rw-state">${REWARDS.map((r) => `<li class="${p.balance >= r.pts ? 'ok' : ''}"><span>${esc(r[lang])}</span><em>${p.balance >= r.pts ? esc(t.canRedeem) : esc(t.need.replace('{n}', money(r.pts - p.balance)))}</em></li>`).join('')}</ul>
      <p class="lbl" style="margin-top:18px">${esc(t.history)}</p>
      <ul class="pts-hist">${p.history.slice(0, 8).map((h) => `<li><span>${esc(t.reasons[h.reason] || h.reason)}${h.ref ? ' · ' + esc(h.ref) : ''}${h.note ? ' · ' + esc(h.note) : ''}<small>${new Date(h.createdAt).toLocaleDateString(lang === 'th' ? 'th-TH-u-ca-gregory' : 'en-GB')}</small></span><b class="${h.delta < 0 ? 'neg' : ''}">${h.delta > 0 ? '+' : ''}${h.delta}</b></li>`).join('')}</ul>
      <p class="fine">${esc(t.redeemNote)}</p>`;
  });
}

// ── how things answer the hand
function initTouch(fx) {
  const root = document.documentElement;
  // buttons are struck: yellow spreads from where the pointer came in, felt flies off on press
  document.addEventListener('pointerover', (e) => { const b = e.target.closest?.('.btn, .tab'); if (!b || b.contains(e.relatedTarget)) return; const r = b.getBoundingClientRect(); b.style.setProperty('--hx', e.clientX - r.left + 'px'); b.style.setProperty('--hy', e.clientY - r.top + 'px'); });
  document.addEventListener('pointerdown', (e) => { const b = e.target.closest?.('.btn'); if (!b || b.disabled) return; const r = b.getBoundingClientRect(); b.style.setProperty('--hx', e.clientX - r.left + 'px'); b.style.setProperty('--hy', e.clientY - r.top + 'px'); if (!b.closest('dialog')) fx.burst(e.clientX, e.clientY, { n: 22, power: 0.75, ground: b.closest('.white, .booker, .admin') ? 'light' : 'dark' }); });
  addEventListener('pointermove', (e) => fx.move(e.clientX, e.clientY, e.pointerType === 'mouse' && !e.target.closest?.('.solid, .booker, dialog, .admin, input')), { passive: true });
  // a ball rolls along the line of the course you point at
  $('#program-rows').addEventListener('pointermove', (e) => { const r = e.target.closest('.prow'); if (r) r.style.setProperty('--bx', Math.max(8, Math.min(r.clientWidth - 22, e.clientX - r.getBoundingClientRect().left - 7)) + 'px'); });
  // headings are rolled on like court paint, once
  if (!reduced) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); $$('.solid .h2, .book > .wrap > .h2, .close .h2').forEach((h) => { h.classList.add('roll'); io.observe(h); }); }
  root.classList.add('fx');
}

// ── boot
async function boot() {
  const root = document.documentElement;
  await Promise.race([Promise.all(['500 40px Plex', '400 17px Plex', '600 17px Plex', '500 17px Jamjuree', '600 17px Jamjuree', 'italic 640 40px Zalando'].map((f) => document.fonts.load(f, 'กA1').catch(() => {}))), new Promise((r) => setTimeout(r, 3000))]);
  let painted = [...document.fonts].some((f) => /Zalando/.test(f.family) && f.status === 'loaded');
  try { scene = createScene($('#gl'), { mobile, reduced }); } catch (e) { console.info('WebGL unavailable, using the still picture'); }
  root.classList.add(scene ? 'gl' : 'no-gl'); root.style.setProperty('--still', `url("${new URL(M('hero-still.webp'), document.baseURI)}")`); root.style.setProperty('--still-p', `url("${new URL(M('hero-still-phone.webp'), document.baseURI)}")`); root.classList.toggle('portrait', innerWidth < innerHeight);
  if (!reduced) { lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95 }); gsap.ticker.lagSmoothing(0); }

  store = await connectStore();
  applyLang(); placeHero();
  booker = createBooker($('#booker'), store, getLang, $('#modal'), () => times?.clear());
  times = createTimetable({ bed: $('#bed'), panel: $('#pick'), days: $('#daybar'), store, getLang, scene, onBook: (sel) => booker.quick($('#quick'), sel) });
  $('.demo').hidden = !(store.kind === 'local' && CLUB.demoBusy);
  admin = createAdmin($('#admin'), store, () => { history.replaceState(null, '', location.pathname + location.search); admin.close(); lenis?.start(); story(scrollY); times.reload(); });

  const fx = createFx({ mobile, reduced }), track = createTrackString($('.track'), reduced);
  initTouch(fx); times.on({ pick: (x, y) => fx.burst(x, y, { n: 30, power: 0.8 }) });
  const nav = initNav(), story = initStory();
  const onScroll = () => nav(scrollY, story(scrollY));
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  scene?.on({ frame: (s) => times.follow(s), pluck: playPluck, hit: playHit });
  // one master loop for scroll and 3D
  gsap.ticker.add((t) => { lenis?.raf(t * 1000); scene?.tick(t); fx.tick(t); track.tick(); });

  let raf = 0;
  addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { root.classList.toggle('portrait', innerWidth < innerHeight); scene?.resize(); placeHero(); times.resize(); onScroll(); }); });
  if (scene) {
    $('#hit').addEventListener('click', () => scene.hit());
    addEventListener('click', (e) => { if (!e.target.closest('a, button, dialog, input, .solid') && scene.onBall(e.clientX, e.clientY)) scene.hit(); });
    addEventListener('pointermove', (e) => scene.pointer(e.clientX, e.clientY), { passive: true });
    addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { scene.leave(); scene.pointer(e.clientX, e.clientY); } }, { passive: true });
    addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') scene.leave(); }, { passive: true }); document.addEventListener('pointerleave', () => scene.leave());
    // On phones the browser takes the touch for scrolling, so follow the finger through touchmove as well. Never blocks the scroll.
    addEventListener('touchmove', (e) => { const p = e.touches[0]; scene.pointer(p.clientX, p.clientY); }, { passive: true }); addEventListener('touchend', () => scene.leave(), { passive: true });
  }
  $('#tension').addEventListener('input', (e) => { const v = +e.target.value; scene?.setTension(v); sayTension(); track.pluck(v, (v - 45) / 20); });
  $('#tension').addEventListener('change', () => scene?.dropBall());
  $('#drop').addEventListener('click', () => scene?.dropBall());
  $$('.sound').forEach((b) => b.addEventListener('click', () => { soundOn = toggleSound(); $$('.sound').forEach((x) => { x.textContent = I18N[lang].hero[soundOn ? 'soundOff' : 'soundOn']; x.setAttribute('aria-pressed', String(soundOn)); }); if (soundOn) for (const i of [6, 9, 12]) setTimeout(() => scene?.pluck(i, 0.8), i * 22); }));
  $('#lang').addEventListener('click', () => { lang = lang === 'th' ? 'en' : 'th'; try { localStorage.setItem('oncourt:lang', lang); } catch {} applyLang(); });
  initLightbox(); initPoints();

  const route = () => { if (location.hash === '#admin') { lenis?.stop(); admin.open(); scene?.setVisible(false); } };
  addEventListener('hashchange', route); route();
  if (location.hash.length > 1 && location.hash !== '#admin' && $(location.hash)) requestAnimationFrame(() => { const el = $(location.hash); scrollTo(0, el.offsetTop); onScroll(); });

  scene?.tick(gsap.ticker.time); $('#loader').classList.add('done'); root.classList.add('ready');
  scene?.hit(true);
  document.fonts.addEventListener?.('loadingdone', () => { if (!painted && document.fonts.check('italic 640 40px Zalando')) { painted = true; scene?.setHeadline(['ON', 'COURT', 'TENNIS CLUB']); } }); // a late font: paint the name again
  if (import.meta.env.DEV) window.__scene = scene;
}
// If anything fails while opening, never leave the visitor on the loading screen.
boot().catch((e) => { console.error(e); const r = document.documentElement; r.classList.remove('gl'); r.classList.add('no-gl', 'ready'); $('#loader').classList.add('done'); });
