// The stage: one fixed racquet over the court. Scroll moves the camera, strings answer the pointer.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import floorLight from './assets/floor-light.webp?url';
import { HEAD, NM, NC, DX, DY, BALL_R, POSE, KEY, LIGHT_RECT, frameParts, stringGeometry, poseGroup, ball as makeBall, dentAt, mulberry } from './racquet.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (t) => t * t * (3 - 2 * t);
const NS = NM + NC, R2 = BALL_R * POSE.scale;
const PRESS = { x: -0.18, y: 0.12, d: 0.24 };
const OPEN = [1.1024, 0.997, 0.8733], SHADE = [0.075, 0.1, 0.165]; // light in the open / share left in shadow

// Same film curve as the approved picture: linear up to the highlights, then a soft shoulder
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  'vec3 CustomToneMapping( vec3 color ) { vec3 c = color * toneMappingExposure; return mix( c, 1. - exp( - c * 1.25 ), smoothstep( .55, 1.1, max( c.r, max( c.g, c.b ) ) ) ); }');

function grainTexture(aniso) {
  const n = 1024, c = document.createElement('canvas'), g = c.getContext('2d'), R = mulberry(3); c.width = c.height = n;
  g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 24000; i++) { const v = R() > 0.5; g.fillStyle = v ? `rgba(255,255,255,${R() * 0.13})` : `rgba(0,0,0,${R() * 0.2})`; const s = 1 + R() * 2.4; g.fillRect(R() * n, R() * n, s, s); }
  for (let i = 0; i < 9; i++) { const x = R() * n, y = R() * n, a = R() * 6.28, l = 60 + R() * 300; g.strokeStyle = `rgba(255,255,255,${0.03 + R() * 0.06})`; g.lineWidth = 1 + R() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}

// Two colours only, the real ones: blue court, red surround, divided by painted lines. Scrolling drives the lines across the floor:
// a red band sweeps past on the way to the timetable (blue again, so a dark gap is easy to read), then red floods the string scene.
const LOOKS = [
  { slat: 0.34, sun: '#fff1dc', bounce: [0.03, 0.12, 0.7], bg: '#0b46d8' },
  { slat: 0, sun: '#fff1dc', bounce: [0.03, 0.12, 0.7], bg: '#0b46d8' },
  { slat: 0.5, sun: '#ffe0b8', bounce: [0.9, 0.2, 0.05], bg: '#d63a0c' },
  { slat: 0.3, sun: '#fff1dc', bounce: [0.03, 0.12, 0.7], bg: '#0b46d8' },
].map((l) => ({ ...l, sun: new THREE.Color(l.sun), bounce: new THREE.Color(...l.bounce), bg: new THREE.Color(l.bg) }));

export function createScene(canvas, { mobile, reduced }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#3a60b4');
  { const g = new THREE.PMREMGenerator(renderer); scene.environment = g.fromScene(new RoomEnvironment(), 0.02).texture; scene.environmentIntensity = 0.28; g.dispose(); }
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 400);

  // ── light
  const T = new THREE.Vector3(3.8, 1.6, 0.4), kd = new THREE.Vector3(...KEY.dir).normalize();
  const sun = new THREE.DirectionalLight(KEY.color, KEY.intensity); sun.position.copy(T).addScaledVector(kd, 14); sun.target.position.copy(T); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); { const c = sun.shadow.camera; c.left = c.bottom = -5.5; c.right = c.top = 5.5; c.near = 1; c.far = 32; } sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  const hemi = new THREE.HemisphereLight(new THREE.Color(0.55, 0.68, 1), new THREE.Color(0.02, 0.12, 0.5), 0.55); scene.add(sun, sun.target, hemi);

  // ── floor: paint, baked light, analytic ball shadow
  // plain light until the baked one arrives; two more tries if the server drops it
  const light = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); light.needsUpdate = true;
  const loadLight = (n) => new THREE.TextureLoader().load(floorLight, (t) => { t.anisotropy = aniso; t.colorSpace = THREE.NoColorSpace; fu.tLight.value = t; dirty = true; }, undefined, () => { if (n) setTimeout(() => loadLight(n - 1), 1500); });
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
  const fu = {
    base: { value: new THREE.Color('#0b3fd6') }, paint: { value: new THREE.Color('#f3f3ee') }, felt: { value: new THREE.Color('#d6ea1e') }, tGrain: { value: grainTexture(aniso) }, tLight: { value: light }, tText: { value: blank },
    lightRect: { value: new THREE.Vector4(LIGHT_RECT.x, LIGHT_RECT.z, LIGHT_RECT.w, LIGHT_RECT.h) }, textRect: { value: new THREE.Vector4(0, 0, 1, 1) }, line: { value: new THREE.Vector4(3.32, 3.84, 400, 401) },
    open: { value: new THREE.Vector3(...OPEN) }, shade: { value: new THREE.Vector3(...SHADE) }, ballP: { value: new THREE.Vector4(0, 5, 0, R2) }, kd: { value: kd }, base2: { value: new THREE.Color('#dc2f06') }, tilt: { value: 0.2 }, slat: { value: new THREE.Vector4(0.42, 0.91, 0.5, 0) }, time: { value: 0 },
    textA: { value: 1 }, shadowK: { value: 1 }, lineA: { value: 1 },
  };
  loadLight(2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShaderMaterial({
    uniforms: fu,
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform vec3 base, paint, felt, open, shade, kd; uniform sampler2D tGrain, tLight, tText; uniform vec4 lightRect, textRect, ballP; uniform vec4 line; uniform float textA, shadowK, lineA, tilt, time; uniform vec3 base2; uniform vec4 slat;
      void main(){
        float g = texture2D(tGrain, w.xz * .25).r * 2.; float g2 = texture2D(tGrain, w.zx * .071 + .3).r * 2.;
        float lz = w.z * cos(tilt) + w.x * sin(tilt); vec3 col = mix(base, base2, smoothstep(line.y - .02, line.y + .02, lz) * (1. - smoothstep(line.z - .02, line.z + .02, lz))) * mix(1., g, .9) * mix(1., g2, .35);
        float fw = fwidth(lz); float ln = lineA * max(smoothstep(line.x - fw, line.x + fw, lz) * (1. - smoothstep(line.y - fw, line.y + fw, lz)), smoothstep(line.z - fw, line.z + fw, lz) * (1. - smoothstep(line.w - fw, line.w + fw, lz)));
        vec2 tu = (w.xz - textRect.xy) / textRect.zw; vec4 tt = all(greaterThan(tu, vec2(0.))) && all(lessThan(tu, vec2(1.))) ? texture2D(tText, vec2(tu.x, 1. - tu.y)) : vec4(0.); float tx = tt.a; float yel = (1. - tt.b / max(tt.a, .001)) * step(ln, tx); // no blue in the texture means ball yellow
        col = mix(col, mix(paint, felt, yel) * mix(1., g, .22), max(ln, tx * textA) * .985);
        vec2 lu = (w.xz - lightRect.xy) / lightRect.zw; vec3 L = vec3(1.);
        if (all(greaterThan(lu, vec2(.004))) && all(lessThan(lu, vec2(.996)))) { L = texture2D(tLight, vec2(lu.x, 1. - lu.y)).rgb; L *= L; L = mix(vec3(1.), L, shadowK); }
        vec3 v = ballP.xyz - w; float t = dot(v, kd); float d = length(v - kd * t); float soft = .02 + .055 * max(t, 0.);
        float lit = t > 0. ? smoothstep(ballP.w - soft, ballP.w + soft, d) : 1.;
        L = mix(min(L, shade), L, lit);
        float q = dot(v, v); L *= 1. - .32 * clamp(ballP.w * ballP.w / q, 0., 1.) * clamp(v.y / sqrt(q), 0., 1.);
        float pm = max(ln, tx * textA); vec3 sheen = vec3(.029, .040, .105) * mix(vec3(.2, .62, .8), vec3(1.), L.g) * (1. - .55 * pm);
        float sl = 1.; if (slat.w > 0.) { float q2 = dot(w.xz, slat.xy) * slat.z + time * .05; float fq = fwidth(q2); float f = abs(fract(q2) - .5) * 2.; float f2 = abs(fract(q2 * .37 + .2) - .5) * 2.; sl = mix(1., smoothstep(.34, .46, f) * mix(.75, 1., smoothstep(.2, .3, f2)), slat.w * (1. - smoothstep(.02, .07, fq))); }
        vec3 key = mix(vec3(sl), vec3(1.), max(ln, tx * textA) * .62) * mix(vec3(1.), vec3(1.10, 1.14, 1.22), tx * textA); // the name reads a little whiter than the lines
        gl_FragColor = vec4(col * L * open * key + col * .13 * key, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);

  // ── racquet
  const rk = poseGroup(new THREE.Group()); scene.add(rk);
  const mats = {
    ivory: new THREE.MeshPhysicalMaterial({ color: '#e9e7de', roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.16 }),
    navy: new THREE.MeshPhysicalMaterial({ color: '#14294f', roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
    dark: new THREE.MeshStandardMaterial({ color: '#16181d', roughness: 0.6 }),
  };
  for (const m of Object.values(mats)) m.side = THREE.DoubleSide;
  for (const [g, m] of frameParts()) { const x = new THREE.Mesh(g, mats[m]); x.castShadow = x.receiveShadow = true; rk.add(x); }
  const su = { uAmp: { value: new Float32Array(NS) }, uDent: { value: new THREE.Vector3(PRESS.x, PRESS.y, PRESS.d) }, uRip: { value: new THREE.Vector4(PRESS.x, PRESS.y, 0.4, 0) } };
  const sm = new THREE.MeshStandardMaterial({ color: '#f2efe2', roughness: 0.42 });
  sm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, su);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aS; uniform float uAmp[${NS}]; uniform vec3 uDent; uniform vec4 uRip;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float a = uAmp[int(aS.x + .5)] * sin(aS.y * PI); if (aS.x < ${NM - 0.5}) transformed.x += a; else transformed.y += a;
          float e = max(0., 1. - pow(position.x / ${HEAD.A.toFixed(3)}, 2.) - pow(position.y / ${HEAD.B.toFixed(3)}, 2.)); float r = distance(position.xy, uDent.xy);
          { float rr = distance(position.xy, uRip.xy); transformed.z += uRip.w * sin((rr - uRip.z) * 17.) * exp(-abs(rr - uRip.z) * 2.6) * min(1., e * 2.6); } transformed.z -= uDent.z * exp(-(sqrt(r * r + .0289) - .17) * 1.9) * min(1., e * 2.6); }`);
  };
  const strings = new THREE.Mesh(stringGeometry(mobile ? 84 : 104, mobile ? 4 : 5), sm); strings.receiveShadow = true; strings.frustumCulled = false; rk.add(strings);

  const ball = makeBall(mobile ? 11000 : 20000); ball.scale.setScalar(POSE.scale); scene.add(ball);

  // ── the hit: streak behind the ball, felt and chalk thrown off the strings
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color('#f4ff4a') }, k: { value: 1 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float k; float h(float n){ return fract(sin(n * 127.1) * 43758.5); } void main(){ float x = abs(u.x - .5) * 2.; float l = floor(u.x * 46.); float r = h(l); float edge = smoothstep(1., .55, x / mix(.42, 1., u.y)); float a = edge * smoothstep(mix(0., .75, r), 1., u.y) * mix(.35, 1., h(l + 9.)); gl_FragColor = vec4(c, a * k); }' }));
  streak.visible = false; scene.add(streak);
  const CH = mobile ? 140 : 420, chips = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.5, 0.4, 2, 5), new THREE.MeshStandardMaterial({ roughness: 1 }), CH), chipD = [];
  { const R = mulberry(21), c = new THREE.Color(); for (let i = 0; i < CH; i++) { const a = R() * 6.283, q = Math.sqrt(R()); chipD.push({ d: new THREE.Vector3(Math.cos(a) * q * 1.25, Math.sin(a) * q * 1.25, 0.35 + R() * 1.3), v: 0.35 + R() ** 2 * 2.6, s: 0.012 + R() ** 4 * 0.05, r: [R() * 6, R() * 6, R() * 6] }); chips.setColorAt(i, c.set(R() < 0.55 ? '#dff03a' : '#f6f6f0')); } chips.frustumCulled = false; chips.visible = false; scene.add(chips); }
  const dm = new THREE.Object3D(), UP = new THREE.Vector3(0, 1, 0);
  const hide = () => { streak.visible = chips.visible = false; su.uRip.value.w = 0; };
  function hitFrame(t, from, to) { // t: seconds after contact
    const has = t > 0 && t < 2.2; streak.visible = has && s < 0.03; chips.visible = has; if (!has) return;
    const dir = to.clone().sub(from), len = Math.min(dir.length(), 7.5); dir.normalize();
    const mid = to.clone().addScaledVector(dir, -len / 2), view = cam.position.clone().sub(mid).normalize(), side = new THREE.Vector3().crossVectors(dir, view).normalize(), nn = new THREE.Vector3().crossVectors(side, dir);
    streak.matrixAutoUpdate = false; streak.matrix.makeBasis(side.multiplyScalar(R2 * 1.95), dir.clone().multiplyScalar(len), nn).setPosition(mid); streak.matrixWorldNeedsUpdate = true;
    const o = new THREE.Vector3();
    for (let i = 0; i < CH; i++) { const p = chipD[i], e = 1 - Math.exp(-t * 3.2); o.set(PRESS.x + p.d.x * p.v * e * 0.9, PRESS.y + p.d.y * p.v * e * 0.9, 0.05 + p.d.z * p.v * e * 1.1); rk.localToWorld(o); dm.position.copy(o); o.set(p.d.x, p.d.y, p.d.z * 0.8).normalize().transformDirection(rk.matrixWorld); dm.quaternion.setFromUnitVectors(UP, o); const w = p.s * (1 - t / 2.4); dm.scale.set(w, w * (2 + p.v * 6 * Math.exp(-t * 3)), w); dm.updateMatrix(); chips.setMatrixAt(i, dm.matrix); }
    chips.instanceMatrix.needsUpdate = true; su.uRip.value.set(PRESS.x, PRESS.y, t * 3.2, 0.11 * Math.exp(-t * 2.4));
  }

  // ── state
  let W = 1, H = 1, dirty = true, visible = true, s = 0, portrait = false, stops = [], grid = null, headline = [];
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 }, amp = new Float32Array(NS), born = new Float32Array(NS).fill(-99), hz = new Float32Array(NS);
  let now = 0, press = 0, pressV = 0, tension = 52, onFrame = () => {}, onHit = () => {}, onPluck = () => {};
  const drop = { on: false, h: 0, v: 0, d: 0, n: 0 }, HOVER = { x: 0.1, y: 0.1, h: 0.62 };
  const n3 = new THREE.Vector3(0, 0, 1).transformDirection(rk.matrixWorld), y3 = new THREE.Vector3(0, 1, 0).transformDirection(rk.matrixWorld);
  const L2W = (x, y, z = 0) => rk.localToWorld(new THREE.Vector3(x, y, z));
  const pose = (pos, look, up, fov) => { const m = new THREE.Matrix4().lookAt(pos, look, up); return { pos, q: new THREE.Quaternion().setFromRotationMatrix(m), fov }; };

  function buildStops() {
    const Y = new THREE.Vector3(0, 1, 0), a = W / H; portrait = a < 1;
    // 0 first screen
    let hero;
    if (portrait) { const dz = H < 720 ? 1.05 : 0.62; hero = pose(new THREE.Vector3(2.95, 15.9, 4.3 + dz), new THREE.Vector3(2.95, 0, 1.8 + dz), Y, 42); } else {
      const k = Math.max(1, 1.6 / a), ex = a < 1.76 ? (a - 1.76) * 3.4 : Math.max(0, (a - 1.78) * 2.2); hero = pose(new THREE.Vector3(ex * 0.5, 15.2 * k, 4.2 * k), new THREE.Vector3(ex * 0.5, 0, -0.1), Y, 31);
    }
    // 1 straight onto the strings: solve the camera from where the timetable wants its cells on screen
    const g = grid || { x0: -8.5 * DX, y0: 7.5 * DY, cols: 17, rows: 15, cell: H * 0.053, left: W * 0.085, top: H * 0.08 };
    const k = g.cell / DY, cx = g.x0 + (W / 2 - g.left) / k, cy = g.y0 - (H / 2 - g.top) / k, dist = (H / k) * POSE.scale / (2 * Math.tan(THREE.MathUtils.degToRad(15)));
    const c = L2W(cx, cy), bed = pose(c.clone().addScaledVector(n3, dist), c, y3, 30);
    // 2 low along the bed
    const nar = clamp(1.6 - a, 0, 0.6) * 1.5;
    const low = portrait ? pose(L2W(0.6, -6.8, 2), L2W(0.05, -0.3, H < 720 ? -1.15 : -0.8), n3, 36) : pose(L2W(-1.1 - nar, -4.1, 2.1), L2W(-1.0 - nar, 0.1, 0.36), n3, 30);
    // 3 empty court for the booking form
    const calmX = -6.3 - Math.max(0, W / H - 1.6) * 4.6; // keeps the racquet clear of the phone number on wide, short screens
    const calm = portrait ? pose(new THREE.Vector3(-7, 17, 2.7), new THREE.Vector3(-7, 0, 0.4), Y, 30) : pose(new THREE.Vector3(calmX, 17, 4.5), new THREE.Vector3(calmX, 0, 2.2), Y, 30);
    stops = [hero, bed, low, calm];
    dirty = true;
  }

  /** The club's name, painted on the court in its own italic. The yellow arc is the ball's flight from the club's logo. */
  function paintHeadline() {
    if (!headline.length) { fu.tText.value = blank; dirty = true; return; }
    const o = portrait ? { x: 0.35, z: 2.92, w: 5.2, h: 3, px: 300, wide: 4.35, x0: 0.2, y0: 0.98 } : { x: -7.3, z: -3.9, w: 7.6, h: 3.9, px: 270, wide: 6.15, x0: 0.3, y0: 1.36 };
    const c = document.createElement('canvas'); c.width = o.w * o.px; c.height = o.h * o.px; const g = c.getContext('2d'); g.scale(o.px, o.px); g.fillStyle = '#fff';
    const font = (px, w) => { g.font = `italic ${w} ${px}px Zalando, 'Arial Black', Arial, sans-serif`; g.letterSpacing = `${-0.02 * px}px`; };
    font(1, 640); const size = o.wide / g.measureText(headline[1]).width, cap = size * 0.7, lh = size * 0.93;
    font(size, 640); g.fillText(headline[0], o.x0, o.y0); g.fillText(headline[1], o.x0, o.y0 + lh); const on = g.measureText(headline[0]).width;
    font(size * 0.3, 560); g.fillText(headline[2], o.x0 + size * 0.02, o.y0 + lh + size * 0.44);
    // the flight of the ball, the green-yellow arc of the club's logo
    g.fillStyle = '#ff0';
    const a = [o.x0 + on + size * 0.16, o.y0 - cap * 0.1], b = [o.x0 + o.wide - size * 0.05, o.y0 - cap * 0.28], top = o.y0 - cap * 1.75;
    g.beginPath(); g.moveTo(...a); g.quadraticCurveTo((a[0] + b[0]) / 2 - size * 0.3, top, ...b); g.quadraticCurveTo((a[0] + b[0]) / 2 - size * 0.2, top + size * 0.34, a[0] + size * 0.17, a[1] + size * 0.07); g.fill();
    const t = new THREE.CanvasTexture(c); t.anisotropy = aniso; t.premultiplyAlpha = true; if (fu.tText.value !== blank) fu.tText.value.dispose();
    fu.tText.value = t; fu.textRect.value.set(o.x, o.z, o.w, o.h); dirty = true;
  }

  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    full = Math.min(devicePixelRatio || 1, mobile ? 1.6 : 1.75); ratio = full; renderer.setPixelRatio(full); renderer.setSize(W, H, false);
    cam.aspect = W / H; const was = portrait; buildStops(); if (was !== portrait || fu.tText.value === blank) paintHeadline(); place(); return portrait;
  }

  function setLook() {
    const i = Math.min(2, Math.floor(s)), a = LOOKS[i], b = LOOKS[i + 1], t = clamp(s - i), q = i === 2 ? (t > 0.5 ? 1 : 0) : smooth(t);
    sun.color.lerpColors(a.sun, b.sun, q); hemi.groundColor.lerpColors(a.bounce, b.bounce, q); scene.background.lerpColors(a.bg, b.bg, i === 1 ? smooth(clamp((t - 0.25) / 0.35)) : q);
    fu.slat.value.w = lerp(a.slat, b.slat, i === 0 ? clamp(t * 1.6) : i === 1 ? clamp((t - 0.6) * 2.5) : q);
    const start = portrait ? 9.6 : 3.75 + clamp(1.6 - W / H, 0, 0.6) * 5.5, far = -15; let y1, y2; // red lies between y1 and y2
    if (s < 1) { const m = clamp((s - 0.03) / 0.75); y1 = lerp(start, far - 9, m); y2 = y1 + lerp(14, 8.5, clamp(m * 2)); } else if (s < 2.5) { const m = clamp((s - 1.12) / 0.6); y1 = -5000; y2 = lerp(far, 34, m * m) + 900 * m ** 14; } else { y1 = portrait ? 200 : 4.5; y2 = 400; }
    fu.line.value.set(y1, y1 + 0.52, y2, y2 + 0.52); fu.time.value = clock;
  }

  // ── the opening shot, held in slow motion: ball drops in, hits, flies at the viewer and hangs there
  const shot = { t: reduced ? 9 : -9, from: new THREE.Vector3() }, IN = 0.42, FLY = new THREE.Vector3(), spot = new THREE.Vector3();
  function heroBall(out) {
    if (portrait) FLY.set(-0.45, 5.4, 1.1); else FLY.set(-1.75, 5.5, 2.15);
    const t = shot.t;
    if (t < 0) { const k = clamp((t + IN) / IN), e = k * k; if (t < -IN) out.copy(shot.from); else out.lerpVectors(shot.from, P0, e); hide(); spin.set(0.9 - e, 0.5, 0.4 + e); su.uDent.value.set(PRESS.x, PRESS.y, PRESS.d * smooth(clamp((k - 0.86) / 0.14))); return; }
    const e = 1 - Math.exp(-t * 5.2), hang = Math.min(t, 40);
    out.copy(P0).addScaledVector(FLY, e); out.y += Math.sin(clock * 0.9) * 0.07 * e; out.x += Math.cos(clock * 0.7) * 0.05 * e;
    spin.set(0.9 + e * 0.2 + hang * 0.05, 0.5 + hang * 0.035, 0.4 + e * 0.3); su.uDent.value.set(PRESS.x, PRESS.y, PRESS.d * Math.exp(-t * 20) * Math.cos(t * 60));
    spot.copy(out); hitFrame(0.21 * (1 - Math.exp(-t * 9)) + hang * 0.0035 + clamp(s / 0.3) * 1.6, P0, spot);
  }

  // ── where the ball is for a scroll position
  const P0 = L2W(PRESS.x, PRESS.y, -PRESS.d + BALL_R + 0.012), P1 = L2W(2.24, -1.4); P1.y = R2 * 0.985; const P3 = new THREE.Vector3(-9.4, R2 * 0.985, 3.58);
  let clock = 0, awake = 0;
  const was = new THREE.Vector3(); let lit = false;
  const bp = new THREE.Vector3(), spin = new THREE.Euler(0.5, 0.3, 1.1);
  function placeBall() {
    if (s < 1.02) {
      heroBall(bp);
      if (s > 0.01) {
        const u = clamp((s - 0.01) / 0.94), a = Math.min(1, u / 0.8), b = clamp((u - 0.8) / 0.2), h = bp.clone();
        if (u > 0.3) hide();
        bp.lerpVectors(h, P1, smooth(Math.min(1, u / 0.97))); bp.y = u < 0.8 ? lerp(h.y, P1.y, a * a) + 4 * 1.5 * a * (1 - a) : P1.y + 4 * 0.55 * b * (1 - b);
        spin.x += u * 5; spin.y += u * 1.4; spin.z += u * 2; su.uDent.value.z *= 1 - u;
      }
    } else if (s < 2.5) { hide();
      const u = smooth(clamp((s - 1) / 0.85)), h = drop.on ? drop.h : HOVER.h;
      bp.lerpVectors(P1, L2W(HOVER.x, HOVER.y, BALL_R + h - drop.d), u); bp.y += Math.sin(u * Math.PI) * 1.2; spin.set(5.5 - u * 2, 1.7, 3.1 + drop.n * 0.4);
      su.uDent.value.set(HOVER.x, HOVER.y, drop.d);
    } else { hide(); bp.copy(P3); if (portrait) bp.set(-5.8, bp.y, H < 720 ? 3.15 : 3); su.uDent.value.z = 0; spin.set(1, 0.2, 0.4); }
    ball.position.copy(bp); ball.rotation.copy(spin); fu.ballP.value.set(bp.x, bp.y, bp.z, R2);
  }

  const qa = new THREE.Quaternion(), off = new THREE.Vector3();
  function place() {
    if (!stops.length) return;
    const i = Math.min(stops.length - 2, Math.floor(s)), t = smooth(clamp(s - i)), a = stops[i], b = stops[i + 1];
    cam.position.lerpVectors(a.pos, b.pos, t); cam.quaternion.copy(qa.copy(a.q).slerp(b.q, t)); cam.fov = lerp(a.fov, b.fov, t);
    if (!reduced && !mobile) { const k = s < 1 ? 1 - smooth(clamp(s * 1.6)) : s > 1.4 && s < 2.4 ? 0.35 : 0; off.set(ptr.sx * 0.28 * k, -ptr.sy * 0.2 * k, 0).applyQuaternion(cam.quaternion); cam.position.add(off); }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    fu.lineA.value = 1;
    fu.textA.value = 1 - smooth(clamp((s - 1.05) / 0.5)); fu.shadowK.value = 1 - 0.8 * smooth(clamp(1 - Math.abs(s - 1) / 0.55)); // on the timetable a dark gap must only mean "taken"
    setLook(); placeBall();
  }

  // ── strings
  const ray = new THREE.Raycaster(), plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n3, L2W(0, 0)), hit = new THREE.Vector3();
  function toBed(x, y) { ray.setFromCamera({ x: (x / W) * 2 - 1, y: 1 - (y / H) * 2 }, cam); if (!ray.ray.intersectPlane(plane, hit)) return null; rk.worldToLocal(hit); return [hit.x, hit.y]; }
  const inside = (x, y) => Math.abs(x / HEAD.A) ** HEAD.N + Math.abs(y / HEAD.B) ** HEAD.N < 0.97;
  function pluck(i, force = 1) {
    if (now - born[i] < 0.05) return;
    const mid = i < NM ? (NM - 1) / 2 : (NC - 1) / 2, k = i < NM ? i : i - NM, edge = Math.abs(k - mid) / mid;
    amp[i] = 0.042 * force * (1 - edge * 0.35); born[i] = now; hz[i] = 13 + edge * 5 + (tension - 52) * 0.25; press += 0.006 * force; dirty = true;
    onPluck({ i, main: i < NM, edge, tension, force });
  }
  let last = null;
  function pointer(x, y) {
    awake = now; ptr.x = (x / W) * 2 - 1; ptr.y = (y / H) * 2 - 1; if (!reduced && !mobile && s < 2.4) dirty = true;
    const p = visible && toBed(x, y);
    if (p && last && inside(...p)) {
      const f = clamp(Math.hypot(p[0] - last[0], p[1] - last[1]) * 5, 0.45, 1);
      const a = [last[0] / DX + (NM - 1) / 2, p[0] / DX + (NM - 1) / 2], b = [last[1] / DY + (NC - 1) / 2, p[1] / DY + (NC - 1) / 2];
      for (let i = Math.ceil(Math.min(...a)); i <= Math.max(...a); i++) if (i >= 0 && i < NM) pluck(i, f);
      for (let j = Math.ceil(Math.min(...b)); j <= Math.max(...b); j++) if (j >= 0 && j < NC) pluck(NM + j, f);
    }
    last = p || null;
  }

  function dropBall() { drop.on = true; drop.h = HOVER.h; drop.v = 0; drop.d = 0; drop.n = 0; dirty = true; }
  function stepDrop(dt) {
    if (!drop.on) return;
    // spring bed: looser strings sink deeper and give more back (exaggerated so the eye can see it)
    const k = lerp(900, 2300, (tension - 45) / 20), back = lerp(0.9, 0.76, (tension - 45) / 20);
    for (let i = 0; i < 6; i++) {
      const h = dt / 6;
      if (drop.d > 0 || drop.h <= 0) {
        if (drop.d <= 0) { drop.d = 1e-5; drop.h = 0; if (drop.v < 0) { drop.n++; onHit({ tension, v: -drop.v }); for (let q = 7; q < 11; q++) { amp[q] = 0.012; born[q] = now; hz[q] = 15; amp[NM + q + 1] = 0.012; born[NM + q + 1] = now; hz[NM + q + 1] = 15; } } }
        drop.v += k * drop.d * h; drop.d -= drop.v * h; if (drop.d <= 0) { drop.d = 0; drop.h = 1e-5; drop.v *= back; }
      } else { drop.v -= 9.5 * h; drop.h += drop.v * h; }
    }
    if (drop.n > 9 || (drop.n > 2 && Math.abs(drop.v) < 0.35 && drop.h < 0.05)) { drop.on = false; drop.rest = 0; }
    dirty = true;
  }

  // Slow graphics cards: fewer pixels while things move, full sharpness as soon as they stop.
  let moving = false, full = 1, ratio = 1, run = 1, slow = 0, busy = 0, lastMove = 0, lastBusy = 0;
  const setRatio = (r) => { if (Math.abs(r - ratio) < 0.01) return; ratio = r; renderer.setPixelRatio(r); };
  function pace(gap) {
    busy++;
    if (busy > 2 && gap < 0.12) slow = gap > 0.021 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 8 && run > 0.55) { run = Math.max(0.55, run - 0.15); slow = 0; }
    if (busy > 2) setRatio(Math.max(0.7, full * run));
  }
  function tick(time) {
    const dt = Math.min(0.05, Math.max(0.001, time - now)); now = time;
    if (!visible || document.hidden) return;
    let live = false, soft = false;
    for (let i = 0; i < NS; i++) {
      const t = now - born[i], e = t < 1.6 ? amp[i] * Math.exp(-t * 3.4) : 0;
      if (e > 0.0004) { su.uAmp.value[i] = e * Math.cos(t * hz[i] * 6.283); live = true; } else su.uAmp.value[i] = 0;
    }
    if (Math.abs(press) > 0.0003 || Math.abs(pressV) > 0.002) { for (let i = 0; i < 10; i++) { pressV += (-420 * press - 9 * pressV) * dt / 10; press = clamp(press + pressV * dt / 10, -0.05, 0.05); } live = true; } else { press = 0; pressV = 0; }
    if (shot.t < 6 && s < 1) { const was0 = shot.t < 0; shot.t += dt; if (was0 && shot.t >= 0) { for (let q = 5; q < 13; q++) { amp[q] = 0.02; born[q] = now; hz[q] = 15; amp[NM + q] = 0.02; born[NM + q] = now; hz[NM + q] = 15; } onHit({ tension, v: 5 }); } live = true; }
    // slow drift of sun stripes and floodlights; stops by itself so a forgotten tab costs nothing
    const drift = !reduced && run > 0.8 && (s < 0.7 || (s > 1.45 && s < 2.4) || s > 2.6) && now - awake < 25;
    if (drift) { clock += dt; if (shot.t >= 6) shot.t += dt; if (now - lastMove > (mobile ? 0.045 : 0.03)) soft = true; }
    if (drop.on) { stepDrop(dt); live = true; }
    ptr.sx += (ptr.x - ptr.sx) * 0.06; ptr.sy += (ptr.y - ptr.sy) * 0.06;
    if (!reduced && !mobile && Math.abs(ptr.x - ptr.sx) + Math.abs(ptr.y - ptr.sy) > 0.002) live = true;
    const more = live || moving; moving = live; if (!dirty && !more && !soft) { if (busy && time - lastBusy > 0.2) { busy = 0; if (ratio !== full) { setRatio(full); renderer.render(scene, cam); } } return; } // one extra frame so everything ends at rest
    if (dirty || live) { pace(time - lastMove); lastBusy = time; } lastMove = time; dirty = false; was.copy(bp); place(); if (!lit || was.distanceToSquared(bp) > 1e-7) { renderer.shadowMap.needsUpdate = true; lit = true; } renderer.render(scene, cam); onFrame(s);
  }

  const v = new THREE.Vector3();
  const toScreen = (p) => { v.copy(p).project(cam); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; };
  resize();
  return {
    resize, tick, pointer, dropBall, pluck,
    get portrait() { return portrait; }, get dropping() { return drop.on; }, renderer,
    leave() { last = null; ptr.x = ptr.y = 0; },
    setStory(x) { if (Math.abs(x - s) > 1e-5) { s = x; dirty = true; awake = now; } },
    setVisible(b) { if (b && !visible) dirty = true; visible = b; },
    setHeadline(l) { headline = l; paintHeadline(); },
    setGrid(g) { grid = g; buildStops(); },
    /** Play the opening hit again: the ball comes back to the strings and is struck once more. */
    hit(first) { if (s > 0.3 || reduced) return; awake = now; shot.from.copy(first ? P0.clone().addScaledVector(n3, 9) : bp); shot.t = -IN; dirty = true; },
    onStrings(x, y) { const p = toBed(x, y); return !!p && inside(...p); },
    onBall(x, y) { if (s > 0.2) return false; const c = toScreen(bp), e = toScreen(bp.clone().add(new THREE.Vector3(R2, 0, 0))); return Math.hypot(x - c[0], y - c[1]) < Math.abs(e[0] - c[0]) * 1.15; },
    setTension(t) { tension = t; },
    bedToScreen: (x, y) => toScreen(L2W(x, y)),
    /** Screen position of a floor point as seen from the first screen, whatever the scroll. */
    heroPoint(x, z) { const c = cam.clone(), h = stops[0]; c.position.copy(h.pos); c.quaternion.copy(h.q); c.fov = h.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); v.set(x, 0, z).project(c); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; },
    on(o) { if (o.frame) onFrame = o.frame; if (o.hit) onHit = o.hit; if (o.pluck) onPluck = o.pluck; },
    invalidate() { dirty = true; },
  };
}
