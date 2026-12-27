// Small effects, all from one idea: a felt ball hitting things. One canvas, one particle pool, nothing drawn while idle.
const YEL = '#dff03a', WHT = '#ffffff', RED = '#e2380c';
export function createFx({ mobile, reduced }) {
  const off = { move() {}, burst() {}, tick() {}, busy: () => false };
  if (reduced) return off;
  const c = document.createElement('canvas'), g = c.getContext('2d'), MAX = mobile ? 90 : 200; if (!g) return off;
  c.id = 'fx'; c.setAttribute('aria-hidden', 'true'); document.body.append(c);
  const pool = Array.from({ length: MAX }, () => ({ life: 0 })), rings = []; let next = 0, dpr = 1, clean = true, px = 0, py = 0, pt = 0, carry = 0, last = 0;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 1.5); c.width = innerWidth * dpr; c.height = innerHeight * dpr; }; size(); addEventListener('resize', size);
  const add = (x, y, vx, vy, life, w, col) => { Object.assign(pool[next], { x, y, vx, vy, life, full: life, w, col }); next = (next + 1) % MAX; clean = false; };
  return {
    busy: () => !clean,
    /** Felt shed by the pointer: the faster it moves, the more flies off. */
    move(x, y, on) {
      const n = performance.now(), dt = Math.max(8, n - pt), vx = (x - px) / dt, vy = (y - py) / dt, sp = Math.hypot(vx, vy); const fresh = n - pt > 120; px = x; py = y; pt = n;
      if (!on || mobile || fresh || sp < 0.35) return;
      carry += Math.min(3.2, sp * 1.2); while (carry >= 1) { carry--; const a = Math.atan2(vy, vx) + (Math.random() - 0.5) * 1.5, v = 60 + Math.random() * 190 * Math.min(2, sp); add(x + (Math.random() - 0.5) * 12, y + (Math.random() - 0.5) * 12, Math.cos(a) * v, Math.sin(a) * v, 0.3 + Math.random() * 0.35, 1.6 + Math.random() * 2, Math.random() < 0.72 ? YEL : WHT); }
    },
    /** Impact: felt and line chalk thrown outwards, with one shock ring. */
    burst(x, y, { n = 26, power = 1, ground = 'dark' } = {}) {
      const cols = ground === 'light' ? [YEL, RED, RED] : [YEL, WHT, YEL];
      for (let i = 0; i < (mobile ? n * 0.6 : n); i++) { const a = Math.random() * 6.283, v = (120 + Math.random() ** 2 * 620) * power; add(x, y, Math.cos(a) * v, Math.sin(a) * v, 0.28 + Math.random() * 0.4, 1.2 + Math.random() * 2, cols[i % 3]); }
      rings.push({ x, y, t: 0, r: 70 * power, col: ground === 'light' ? RED : WHT }); clean = false;
    },
    tick(t) {
      const dt = Math.min(0.05, t - last); last = t; if (clean) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); g.lineCap = 'round'; let live = 0;
      for (const p of pool) { if (p.life <= 0) continue; p.life -= dt; live++; const k = Math.max(0, p.life / p.full), d = Math.exp(-dt * 4.2); p.vx *= d; p.vy = p.vy * d + 340 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, k * 1.6); g.strokeStyle = p.col; g.lineWidth = p.w; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); g.stroke(); }
      for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt / 0.42; if (r.t >= 1) { rings.splice(i, 1); continue; } live++; const e = 1 - (1 - r.t) ** 3; g.globalAlpha = (1 - r.t) * 0.9; g.strokeStyle = r.col; g.lineWidth = 5 * (1 - r.t) + 0.5; g.beginPath(); g.arc(r.x, r.y, r.r * e, 0, 6.283); g.stroke(); }
      g.globalAlpha = 1; if (!live) { clean = true; g.clearRect(0, 0, innerWidth, innerHeight); }
    },
  };
}

/** The slider's track is a string: it swings when moved, wide and slow when loose, short and quick when tight. */
export function createTrackString(svg, reduced) {
  const path = svg.querySelector('path'); let amp = 0, k = 52, at = 0.35, t0 = 0, still = false;
  const draw = (y) => { let d = 'M0 22'; for (let i = 1; i <= 40; i++) { const u = i / 40, s = u < at ? u / at : (1 - u) / (1 - at); d += `L${(u * 400).toFixed(1)} ${(22 + y * Math.sin((s * Math.PI) / 2)).toFixed(2)}`; } path.setAttribute('d', d); };
  draw(0);
  return { pluck(v, pos) { k = v; at = Math.min(0.92, Math.max(0.08, pos)); if (!reduced) { amp = 15 - (v - 45) * 0.45; t0 = performance.now(); still = false; } }, tick() { if (still) return; const t = (performance.now() - t0) / 1000, a = amp * Math.exp(-t * 4.2); if (a < 0.15) { still = true; draw(0); return; } draw(a * Math.cos(t * (24 + (k - 45) * 2.2))); } };
}

/** Ball lands on the line, drawn like a line-call replay. Shown once a booking is received. */
export const LINE_CALL = `<svg class="call" viewBox="0 0 380 150" aria-hidden="true"><rect width="380" height="150" fill="#0b46d8"/><path d="M0 150 L380 96 V150Z" fill="#d63a0c"/><path d="M0 141 L380 87 V101 L0 155Z" fill="#f3f3ee"/><path class="call-path" pathLength="1" d="M-6 40 C70 -6 160 10 232 109" fill="none" stroke="#dff03a" stroke-width="3"/><ellipse class="call-mark" cx="233" cy="114" rx="17" ry="6" transform="rotate(-8 233 114)" fill="#14294f"/><g class="call-ball"><circle r="12" fill="#dff03a"/><path d="M-10 -6 C-3 -3 -3 6 -9 8 M10 -7 C4 -2 4 5 10 6" fill="none" stroke="#fff" stroke-width="2.4"/></g></svg>`;
