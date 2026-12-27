// String sounds made in the browser (no audio files). Silent until the visitor turns them on.
let ctx = null, on = false, bus = null;
const cache = new Map();

export function toggleSound() {
  on = !on;
  if (on && !ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    bus = ctx.createDynamicsCompressor(); const g = ctx.createGain(); g.gain.value = 0.5; bus.connect(g).connect(ctx.destination);
  }
  if (on) ctx.resume();
  return on;
}

// Karplus–Strong plucked string
function pluckBuffer(hz) {
  const key = Math.round(hz / 6); if (cache.has(key)) return cache.get(key);
  const sr = ctx.sampleRate, n = Math.floor(sr * 0.55), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), N = Math.round(sr / hz), ring = Float32Array.from({ length: N }, () => Math.random() * 2 - 1);
  for (let i = 0; i < n; i++) { const k = i % N, v = ring[k]; ring[k] = 0.984 * 0.5 * (v + ring[(k + 1) % N]); d[i] = v * Math.exp((-i / sr) * 7); }
  cache.set(key, b); return b;
}
let last = 0;
export function playPluck({ edge, main, tension, force }) {
  if (!on || !ctx || ctx.currentTime - last < 0.012) return; last = ctx.currentTime;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = pluckBuffer((main ? 420 : 520) * (1 + edge * 0.55) * Math.sqrt(tension / 52)); g.gain.value = 0.32 * force; s.connect(g).connect(bus); s.start();
}
export function playHit({ tension, v }) {
  if (!on || !ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = 190 + (tension - 45) * 9; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
  g.gain.setValueAtTime(Math.min(0.9, v * 0.25), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.17); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.2);
}
