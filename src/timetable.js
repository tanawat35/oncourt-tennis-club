// The booking timetable that lives in the gaps between the strings.
// Wide screens: 7 days × 2 courts × every hour. Small screens: one day, 4 gaps across.
import { CLUB, I18N } from './content.js';
import { dateKey, pad, courtPrice } from './store.js';
import { DX, DY } from './racquet.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => Number(n).toLocaleString('en-US');

// CSS matrix that maps a w × h box onto four screen points (tl, tr, br, bl)
function quadMatrix(w, h, p) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det, k = (dx1 * sy - sx * dy1) / det;
  const m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`;
}

export function createTimetable({ bed, panel, days: dayBar, store, getLang, scene, onBook }) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dayAt = (i) => { const d = new Date(today); d.setDate(d.getDate() + i); return d; };
  const hours = Array.from({ length: CLUB.closeHour - CLUB.openHour }, (_, i) => CLUB.openHour + i);
  const weeks = Math.max(1, Math.floor(CLUB.bookAheadDays / 7));
  const st = { week: 0, day: new Date().getHours() >= CLUB.closeHour - 1 ? 1 : 0, court: CLUB.courts[0].id, sel: null, occ: {}, loading: true, focus: 0 };
  let geo = null, onPick = () => {}, waveT = 0;
  const L = () => getLang(), T = () => I18N[L()].times, name = (id) => CLUB.courts.find((c) => c.id === id)[L()];

  function layout() {
    const W = innerWidth, H = innerHeight, week = W >= 1180 && W / H > 1.25 && hours.length <= 16;
    if (week) {
      const rows = 1 + 7 * CLUB.courts.length, cols = hours.length + 1;
      let cell = Math.min((H - 48) / (rows + 0.4), 72); const left = W * 0.07;
      const room = W - left - 40 - 280 - 48; cell = Math.min(cell, room / (cols + 3.1) * (DY / DX));
      geo = { mode: 'week', rows, cols, cell, cw: (cell * DX) / DY, left, top: (H - rows * cell) / 2, x0: -8.5 * DX, y0: 7.5 * DY };
    } else {
      const rows = Math.ceil(hours.length / 4), side = W > H, low = H < 720, topH = side ? 0 : low ? 190 : 252, botH = side ? 0 : low ? 96 : 128;
      const w = side ? W * 0.5 : W, h = H - topH - botH;
      const cw = Math.min(116, (w - 40) / 4.25, ((h - 20) / (rows + 0.1)) * (DX / DY)), cell = (cw * DY) / DX;
      geo = { mode: 'day', side, rows, cols: 4, cell, cw, left: side ? W - w + (w - 4 * cw) / 2 : (W - 4 * cw) / 2, top: topH + (h - rows * cell) / 2, x0: -1.5 * DX, y0: (rows / 2 + 0.5) * DY, topH, botH };
    }
    document.documentElement.dataset.bed = geo.mode + (geo.side ? '-side' : '');
    const r = document.documentElement.style; r.setProperty('--panel-x', geo.mode === 'week' ? Math.round(geo.left + (geo.cols + 3.1) * geo.cw + 48) + 'px' : '0px'); r.setProperty('--top-h', (geo.topH || 0) + 'px'); r.setProperty('--bot-h', (geo.botH || 0) + 'px');
    bed.style.width = geo.cols * geo.cw + 'px'; bed.style.height = geo.rows * geo.cell + 'px';
    bed.style.setProperty('--cw', geo.cw + 'px'); bed.style.setProperty('--ch', geo.cell + 'px'); bed.style.gridTemplateColumns = `repeat(${geo.cols}, ${geo.cw}px)`; bed.style.gridAutoRows = geo.cell + 'px';
    scene?.setGrid(geo);
    if (!scene) { bed.style.transform = 'none'; bed.style.left = geo.left + 'px'; bed.style.top = geo.top + 'px'; }
  }

  const shown = () => (geo.mode === 'week' ? Array.from({ length: 7 }, (_, i) => dayAt(st.week * 7 + i)) : [dayAt(st.day)]);
  function state(key, court, h) {
    const now = new Date();
    if (key === dateKey(now) && h <= now.getHours()) return 'past';
    if (!st.occ[key]) return 'wait';
    return st.occ[key][`${court}:${h}`] ? 'taken' : 'free';
  }
  const dayName = (d) => { const t = I18N[L()]; return `${t.weekdays[d.getDay()]} ${d.getDate()} ${t.months[d.getMonth()]}`; };
  const shortDay = (d) => `${d.getDate()} ${I18N[L()].months[d.getMonth()]}`;
  const keyDate = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };

  function cell(d, court, h, i) {
    const key = dateKey(d), s = state(key, court, h), t = T(), on = st.sel && st.sel.date === key && st.sel.court === court && st.sel.hour === h;
    const label = `${dayName(d)} ${pad(h)}:00 ${name(court)} ${t[s]}${s === 'free' ? ` ${money(courtPrice(h, 1))} ${t.baht}` : ''}`;
    const per = geo.mode === 'week' ? hours.length : 4, wv = Math.round((i % per) * 14 + Math.floor(i / per) * 16);
    return `<button type="button" role="gridcell" style="--w:${wv}ms" class="slot ${s}${on ? ' on' : ''}" data-d="${key}" data-c="${court}" data-h="${h}" data-i="${i}" tabindex="${i === st.focus ? 0 : -1}" ${s === 'free' ? '' : 'aria-disabled="true"'} aria-selected="${!!on}" aria-label="${esc(label)}"><span>${on || geo.mode === 'day' ? pad(h) + ':00' : ''}</span></button>`;
  }

  function renderBed() {
    const t = I18N[L()]; let html = '', i = 0;
    if (geo.mode === 'week') {
      html += `<span class="lab"></span>${hours.map((h) => `<span class="lab hr" data-lh="${h}" aria-hidden="true">${h}</span>`).join('')}`;
      for (const d of shown()) CLUB.courts.forEach((c, k) => { html += `<span class="lab dy ${k ? 'b' : 'a'}" data-ld="${dateKey(d)}" aria-hidden="true">${k ? d.getDate() : t.weekdays[d.getDay()]}</span>${hours.map((h) => cell(d, c.id, h, i++)).join('')}`; });
    } else for (const h of hours) html += cell(dayAt(st.day), st.court, h, i++);
    const keep = bed.contains(document.activeElement);
    bed.innerHTML = html; bed.setAttribute('aria-label', T().grid);
    if (keep) bed.querySelector('[tabindex="0"]')?.focus({ preventScroll: true });
  }

  function renderBars() {
    const t = T(), i18 = I18N[L()];
    dayBar.innerHTML = geo.mode === 'week'
      ? (weeks > 1 ? `<div class="seg" role="group" aria-label="${esc(t.weekPick)}">${Array.from({ length: weeks }, (_, w) => `<button type="button" data-week="${w}" aria-pressed="${st.week === w}">${shortDay(dayAt(w * 7))} – ${shortDay(dayAt(w * 7 + 6))}</button>`).join('')}</div>` : '')
      : `<div class="daystrip" role="group" aria-label="${esc(i18.book.date)}">${Array.from({ length: weeks * 7 }, (_, i) => { const d = dayAt(i); return `<button type="button" data-day="${i}" aria-pressed="${st.day === i}"><small>${i18.weekdays[d.getDay()]}</small><b>${d.getDate()}</b></button>`; }).join('')}</div>
        <div class="seg" role="group" aria-label="${esc(i18.book.court)}">${CLUB.courts.map((c) => `<button type="button" data-court="${c.id}" aria-pressed="${st.court === c.id}">${esc(c[L()])}</button>`).join('')}</div>`;
  }

  function renderPanel() {
    const t = T(), s = st.sel;
    panel.innerHTML = s
      ? `<p class="pick"><b>${esc(dayName(keyDate(s.date)))} ${pad(s.hour)}:00–${pad(s.hour + 1)}:00</b><br>${esc(name(s.court))} · ${money(courtPrice(s.hour, 1))} ${esc(t.baht)} <small>${esc(t.sample)}</small></p><button class="btn" type="button" data-go>${esc(t.book)}</button>`
      : `<p class="pick none">${esc(t.pick)}${geo.mode === 'day' && !geo.side && store.kind === 'local' && CLUB.demoBusy ? `<br><small>${esc(t.demo)}</small>` : ''}</p>`;
  }

  async function load() {
    const keys = shown().map(dateKey);
    await Promise.all(keys.map(async (k) => { try { st.occ[k] = await store.occupancy(k); } catch { st.occ[k] ||= {}; } }));
    if (st.sel && state(st.sel.date, st.sel.court, st.sel.hour) !== 'free') st.sel = null;
    renderBed(); renderPanel();
  }
  function render() { renderBars(); renderBed(); renderPanel(); }

  // ── input
  bed.addEventListener('click', (e) => {
    const b = e.target.closest('.slot'); if (!b) return;
    st.focus = +b.dataset.i;
    if (!b.classList.contains('free')) { renderBed(); return; }
    st.sel = { date: b.dataset.d, court: b.dataset.c, hour: +b.dataset.h };
    const r = b.getBoundingClientRect(); onPick(r.x + r.width / 2, r.y + r.height / 2);
    { const per = geo.mode === 'week' ? hours.length : 4, col = st.focus % per + (geo.mode === 'week' ? 1 : 7), row = Math.floor(st.focus / per); scene?.pluck(col, 1); scene?.pluck(col + 1, 1); const cr = geo.mode === 'week' ? 34 - row : 29 - row; scene?.pluck(Math.max(18, Math.min(37, cr)), 1); scene?.pluck(Math.max(18, Math.min(37, cr + 1)), 1); }
    renderBed(); renderPanel();
  });
  // point at a gap and its hour and day light up
  bed.addEventListener('pointerover', (e) => { const b = e.target.closest('.slot'); bed.querySelectorAll('.hot').forEach((x) => x.classList.remove('hot')); if (b) bed.querySelectorAll(`[data-lh="${b.dataset.h}"], [data-ld="${b.dataset.d}"]`).forEach((x) => x.classList.add('hot')); });
  bed.addEventListener('pointerleave', () => bed.querySelectorAll('.hot').forEach((x) => x.classList.remove('hot')));
  const wave = () => { bed.classList.remove('wave'); void bed.offsetWidth; bed.classList.add('wave'); clearTimeout(waveT); waveT = setTimeout(() => bed.classList.remove('wave'), 1100); };
  bed.addEventListener('keydown', (e) => {
    const per = geo.mode === 'week' ? hours.length : 4, n = bed.querySelectorAll('.slot').length, move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: per, ArrowUp: -per }[e.key];
    if (!move) return; e.preventDefault();
    const to = st.focus + move; if (to < 0 || to >= n) return;
    bed.querySelector(`[data-i="${st.focus}"]`).tabIndex = -1; st.focus = to; const b = bed.querySelector(`[data-i="${to}"]`); b.tabIndex = 0; b.focus({ preventScroll: true });
  });
  dayBar.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.week) st.week = +b.dataset.week;
    if (b.dataset.day) { st.day = +b.dataset.day; st.sel = null; }
    if (b.dataset.court) { st.court = b.dataset.court; st.sel = null; }
    st.focus = 0; const sel = [...b.attributes].find((a) => /^data-/.test(a.name)); renderBars(); dayBar.querySelector(`[${sel.name}="${sel.value}"]`)?.focus({ preventScroll: true }); renderBed(); renderPanel(); load().then(wave);
  });
  panel.addEventListener('click', (e) => { if (e.target.closest('[data-go]') && st.sel) onBook({ ...st.sel }); });

  // ── keep the sheet glued to the strings while the camera moves
  let shownNow = null;
  function follow(s) {
    const a = Math.min(1, Math.max(0, (s - 0.72) / 0.2)) * (1 - Math.min(1, Math.max(0, (s - 1.06) / 0.2))), vis = a > 0.01;
    if (vis !== shownNow) { shownNow = vis; bed.classList.toggle('show', vis); if (vis) wave(); }
    if (!vis) return;
    bed.style.opacity = a; bed.style.pointerEvents = a > 0.9 ? 'auto' : 'none';
    if (Math.abs(s - 1) < 0.002) { bed.style.transform = `translate(${geo.left}px,${geo.top}px)`; return; }
    const x1 = geo.x0 + geo.cols * DX, y1 = geo.y0 - geo.rows * DY, p = scene.bedToScreen;
    bed.style.transform = quadMatrix(geo.cols * geo.cw, geo.rows * geo.cell, [p(geo.x0, geo.y0), p(x1, geo.y0), p(x1, y1), p(geo.x0, y1)]);
  }

  layout(); render(); load();
  store.subscribe?.(load);
  return { resize() { const m = geo.mode; layout(); if (m !== geo.mode) { st.sel = null; st.focus = 0; load(); } render(); }, render, reload: load, on(o) { if (o.pick) onPick = o.pick; }, follow, clear() { st.sel = null; render(); load(); }, get geo() { return geo; } };
}
