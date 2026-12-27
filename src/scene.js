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

export function createScene(canvas, { mobile, reduced, mood = null }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#3a60b4');
  { const g = new THREE.PMREMGenerator(renderer); scene.environment = g.fromScene(new RoomEnvironment(), 0.02).texture; scene.environmentIntensity = 0.28; g.dispose(); }
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 400);

  // ── light
  const T = new THREE.Vector3(3.8, 1.6, 0.4), kd = new THREE.Vector3(...KEY.dir).normalize();
  const sun = new THREE.DirectionalLight(mood?.sun || KEY.color, KEY.intensity * (mood?.sunK ?? 1)); sun.position.copy(T).addScaledVector(kd, 14); sun.target.position.copy(T); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); { const c = sun.shadow.camera; c.left = c.bottom = -5.5; c.right = c.top = 5.5; c.near = 1; c.far = 32; } sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.add(sun, sun.target, new THREE.HemisphereLight(new THREE.Color(...(mood?.sky || [0.55, 0.68, 1])), new THREE.Color(...(mood?.bounce || [0.02, 0.12, 0.5])), mood?.hemi ?? 0.55));

  // ── floor: paint, baked light, analytic ball shadow
  const light = new THREE.TextureLoader().load(floorLight, () => { dirty = true; }); light.anisotropy = aniso; light.colorSpace = THREE.NoColorSpace;
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
  const fu = {
    base: { value: new THREE.Color(mood?.in || '#1b4da8') }, paint: { value: new THREE.Color('#f3f3ee') }, tGrain: { value: grainTexture(aniso) }, tLight: { value: light }, tText: { value: blank },
    lightRect: { value: new THREE.Vector4(LIGHT_RECT.x, LIGHT_RECT.z, LIGHT_RECT.w, LIGHT_RECT.h) }, textRect: { value: new THREE.Vector4(0, 0, 1, 1) }, line: { value: new THREE.Vector2(3.32, 3.84) },
    open: { value: new THREE.Vector3(...OPEN) }, shade: { value: new THREE.Vector3(...SHADE) }, ballP: { value: new THREE.Vector4(0, 5, 0, R2) }, kd: { value: kd }, base2: { value: new THREE.Color(mood?.out || '#1b4da8') }, tilt: { value: mood?.tilt || 0 }, amb: { value: new THREE.Vector3(...(mood?.amb || [0, 0, 0])) }, keyC: { value: new THREE.Vector3(...(mood?.key || [1, 1, 1])) }, spA: { value: new THREE.Vector4(...(mood?.spA || [0, 0, 1, 0])) }, spB: { value: new THREE.Vector4(...(mood?.spB || [0, 0, 1, 0])) }, spAc: { value: new THREE.Vector3(...(mood?.spAc || [0, 0, 0])) }, spBc: { value: new THREE.Vector3(...(mood?.spBc || [0, 0, 0])) }, slat: { value: new THREE.Vector4(...(mood?.slat || [1, 0, 1, 0])) }, time: { value: 0 }, moody: { value: mood ? 1 : 0 },
    textA: { value: 1 }, shadowK: { value: 1 }, lineA: { value: 1 },
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShaderMaterial({
    uniforms: fu,
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform vec3 base, paint, open, shade, kd; uniform sampler2D tGrain, tLight, tText; uniform vec4 lightRect, textRect, ballP; uniform vec2 line; uniform float textA, shadowK, lineA, tilt, time, moody; uniform vec3 base2, amb, keyC, spAc, spBc; uniform vec4 spA, spB, slat;
      void main(){
        float g = texture2D(tGrain, w.xz * .25).r * 2.; float g2 = texture2D(tGrain, w.zx * .071 + .3).r * 2.;
        float lz = w.z * cos(tilt) + w.x * sin(tilt); vec3 col = mix(base, base2, smoothstep(line.y - .02, line.y + .02, lz)) * mix(1., g, .9) * mix(1., g2, .35);
        float fw = fwidth(lz); float ln = lineA * smoothstep(line.x - fw, line.x + fw, lz) * (1. - smoothstep(line.y - fw, line.y + fw, lz));
        vec2 tu = (w.xz - textRect.xy) / textRect.zw; float tx = all(greaterThan(tu, vec2(0.))) && all(lessThan(tu, vec2(1.))) ? texture2D(tText, vec2(tu.x, 1. - tu.y)).a : 0.;
        col = mix(col, paint * mix(1., g, .22), max(ln, tx * textA) * .985);
        vec2 lu = (w.xz - lightRect.xy) / lightRect.zw; vec3 L = vec3(1.);
        if (all(greaterThan(lu, vec2(.004))) && all(lessThan(lu, vec2(.996)))) { L = texture2D(tLight, vec2(lu.x, 1. - lu.y)).rgb; L *= L; L = mix(vec3(1.), L, shadowK); }
        vec3 v = ballP.xyz - w; float t = dot(v, kd); float d = length(v - kd * t); float soft = .02 + .055 * max(t, 0.);
        float lit = t > 0. ? smoothstep(ballP.w - soft, ballP.w + soft, d) : 1.;
        L = mix(min(L, shade), L, lit);
        float q = dot(v, v); L *= 1. - .32 * clamp(ballP.w * ballP.w / q, 0., 1.) * clamp(v.y / sqrt(q), 0., 1.);
        float pm = max(ln, tx * textA); vec3 sheen = vec3(.029, .040, .105) * mix(vec3(.2, .62, .8), vec3(1.), L.g) * (1. - .55 * pm);
        float sl = 1.; if (slat.w > 0.) { float q2 = dot(w.xz, slat.xy) * slat.z + time * .05; float f = abs(fract(q2) - .5) * 2.; float f2 = abs(fract(q2 * .37 + .2) - .5) * 2.; sl = mix(1., smoothstep(.34, .46, f) * mix(.75, 1., smoothstep(.2, .3, f2)), slat.w); }
        vec3 key = keyC * mix(vec3(sl), vec3(1.), max(ln, tx) * .62); vec3 sp = vec3(0.);
        if (spA.w > 0.) { float a = length(w.xz - spA.xy) / spA.z; sp += spAc * (1. - smoothstep(.93, 1., a)) * (1.15 - a * .35); }
        if (spB.w > 0.) { float a = length(w.xz - spB.xy) / spB.z; sp += spBc * (1. - smoothstep(.93, 1., a)) * (1.15 - a * .35); }
        gl_FragColor = vec4(col * L * open * (key + sp) + col * amb + mix(sheen, col * .13, moody) * min(vec3(1.), key + sp + amb), 1.);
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
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(mood?.trail || '#e6f53a') }, k: { value: 1 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float k; float h(float n){ return fract(sin(n * 127.1) * 43758.5); } void main(){ float x = abs(u.x - .5) * 2.; float l = floor(u.x * 46.); float r = h(l); float edge = smoothstep(1., .55, x / mix(.42, 1., u.y)); float a = edge * smoothstep(mix(0., .75, r), 1., u.y) * mix(.35, 1., h(l + 9.)); gl_FragColor = vec4(c, a * k); }' }));
  streak.visible = false; scene.add(streak);
  const CH = mobile ? 140 : 420, chips = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.5, 0.4, 2, 5), new THREE.MeshStandardMaterial({ roughness: 1 }), CH), chipD = [];
  { const R = mulberry(21), c = new THREE.Color(); for (let i = 0; i < CH; i++) { const a = R() * 6.283, q = Math.sqrt(R()); chipD.push({ d: new THREE.Vector3(Math.cos(a) * q * 1.25, Math.sin(a) * q * 1.25, 0.35 + R() * 1.3), v: 0.35 + R() ** 2 * 2.6, s: 0.012 + R() ** 4 * 0.05, r: [R() * 6, R() * 6, R() * 6] }); chips.setColorAt(i, c.set(R() < 0.55 ? '#dff03a' : '#f6f6f0')); } chips.frustumCulled = false; chips.visible = false; scene.add(chips); }
  const dm = new THREE.Object3D(), UP = new THREE.Vector3(0, 1, 0);
  const hide = () => { streak.visible = chips.visible = false; su.uRip.value.w = 0; };
  function hitFrame(t, from, to) { // t: seconds after contact
    const has = t > 0 && t < 2.2; streak.visible = chips.visible = has; if (!has) return;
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
    if (portrait) { const dz = H < 720 ? 0.55 : 0; hero = pose(new THREE.Vector3(2.95, 15.9, 4.3 + dz), new THREE.Vector3(2.95, 0, 1.8 + dz), Y, 42); } else {
      const k = Math.max(1, 1.6 / a), ex = Math.max(0, (a - 1.78) * 2.2); hero = pose(new THREE.Vector3(ex * 0.5, 15.9 * k, 2.6 * k), new THREE.Vector3(ex * 0.5, 0, -0.1), Y, 30); if (mood?.cam) hero = pose(new THREE.Vector3(...mood.cam[0]), new THREE.Vector3(...mood.cam[1]), new THREE.Vector3(Math.sin(mood.roll || 0), 0, -Math.cos(mood.roll || 0)), mood.cam[2]);
    }
    // 1 straight onto the strings: solve the camera from where the timetable wants its cells on screen
    const g = grid || { x0: -8.5 * DX, y0: 7.5 * DY, cols: 17, rows: 15, cell: H * 0.053, left: W * 0.085, top: H * 0.08 };
    const k = g.cell / DY, cx = g.x0 + (W / 2 - g.left) / k, cy = g.y0 - (H / 2 - g.top) / k, dist = (H / k) * POSE.scale / (2 * Math.tan(THREE.MathUtils.degToRad(15)));
    const c = L2W(cx, cy), bed = pose(c.clone().addScaledVector(n3, dist), c, y3, 30);
    // 2 low along the bed
    const nar = clamp(1.6 - a, 0, 0.6) * 1.5;
    const low = portrait ? pose(L2W(0.6, -6.8, 2), L2W(0.05, -0.3, H < 720 ? -1.15 : -0.8), n3, 36) : pose(L2W(-1.1 - nar, -4.1, 2.1), L2W(-1.0 - nar, 0.1, 0.36), n3, 30);
    // 3 empty court for the booking form
    const calm = portrait ? pose(new THREE.Vector3(-7, 17, 2.7), new THREE.Vector3(-7, 0, 0.4), Y, 30) : pose(new THREE.Vector3(-5.5, 17, 4.5), new THREE.Vector3(-5.5, 0, 2.2), Y, 30);
    stops = [hero, bed, low, calm];
    dirty = true;
  }

  function paintHeadline() {
    if (!headline.length) return;
    const o = portrait ? { x: 0.42, z: 3.0, w: 5.2, h: 2.62, px: 300, size: 0.54, lh: 0.77, first: 0.65 } : { x: -6.12, z: -2.2, w: 7.4, h: 3.35, px: 236, size: 0.71, lh: 1, first: 0.78 };
    const c = document.createElement('canvas'); c.width = o.w * o.px; c.height = o.h * o.px; const g = c.getContext('2d'); g.fillStyle = '#fff';
    let size = o.size; g.font = `500 ${size * o.px}px Plex`;
    const wide = Math.max(...headline.map((l) => g.measureText(l).width)), room = (portrait ? 4.95 : 6.2) * o.px; if (wide > room) { size *= room / wide; g.font = `500 ${size * o.px}px Plex`; }
    headline.forEach((l, i) => g.fillText(l, 0.12 * o.px, (o.first + i * o.lh) * o.px));
    const t = new THREE.CanvasTexture(c); t.anisotropy = aniso; if (fu.tText.value !== blank) fu.tText.value.dispose();
    fu.tText.value = t; fu.textRect.value.set(o.x, o.z, o.w, o.h); fu.line.value.set(portrait ? 200 : 3.32, portrait ? 201 : 3.84); dirty = true;
  }

  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    full = Math.min(devicePixelRatio || 1, mobile ? 1.6 : 1.75); ratio = full; renderer.setPixelRatio(full); renderer.setSize(W, H, false);
    cam.aspect = W / H; const was = portrait; buildStops(); if (was !== portrait || fu.tText.value === blank) paintHeadline(); place(); return portrait;
  }

  // ── where the ball is for a scroll position
  const P0 = L2W(PRESS.x, PRESS.y, -PRESS.d + BALL_R + 0.012), P1 = L2W(2.2, -1.22); P1.y = R2 * 0.985; const P3 = new THREE.Vector3(-9.4, R2 * 0.985, 3.58);
  let intro = 0, introV = 0;
  const was = new THREE.Vector3(); let lit = false;
  const bp = new THREE.Vector3(), spin = new THREE.Euler(0.5, 0.3, 1.1);
  function placeBall() {
    let depth = 0;
    if (mood && s < 0.05) { const to = P0.clone().add(new THREE.Vector3(...mood.fly)); hitFrame(mood.t, P0, to); bp.copy(to); spin.set(...(mood.spin || [0.9, 0.5, 0.4])); su.uDent.value.set(PRESS.x, PRESS.y, -0.05); } else if (s < 0.05) { bp.copy(P0).addScaledVector(n3, intro); depth = intro > 0 ? 0 : PRESS.d + press; bp.addScaledVector(n3, -press * POSE.scale); spin.set(0.5, 0.3, 1.1); su.uDent.value.set(PRESS.x, PRESS.y, depth); } else if (s <= 1.02) { hide();
      const u = clamp((s - 0.05) / 0.9); depth = PRESS.d * Math.exp(-u * 16) * Math.cos(u * 58);
      const a = Math.min(1, u / 0.8), b = clamp((u - 0.8) / 0.2);
      bp.lerpVectors(P0, P1, Math.min(1, u / 0.97)); const base = lerp(P0.y, P1.y, a);
      bp.y = u < 0.8 ? base + 4 * 5.2 * a * (1 - a) : P1.y + 4 * 0.55 * b * (1 - b);
      spin.set(0.5 + u * 5, 0.3 + u * 1.4, 1.1 + u * 2); su.uDent.value.set(PRESS.x, PRESS.y, depth);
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
    fu.lineA.value = 1 - smooth(clamp(1 - (Math.abs(s - 2) - 0.25) / 0.4));
    fu.textA.value = 1 - smooth(clamp((s - 1.05) / 0.5)); if (mood?.slat) fu.slat.value.w = mood.slat[3] * (1 - smooth(clamp(1 - Math.abs(s - 1) / 0.55))); fu.shadowK.value = 1 - 0.8 * smooth(clamp(1 - Math.abs(s - 1) / 0.55)); // on the timetable a dark gap must only mean "taken"
    placeBall();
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
    ptr.x = (x / W) * 2 - 1; ptr.y = (y / H) * 2 - 1; if (!reduced && !mobile && s < 2.4) dirty = true;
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
  let moving = false, full = 1, ratio = 1, run = 1, slow = 0, busy = 0, lastMove = 0;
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
    let live = false;
    for (let i = 0; i < NS; i++) {
      const t = now - born[i], e = t < 1.6 ? amp[i] * Math.exp(-t * 3.4) : 0;
      if (e > 0.0004) { su.uAmp.value[i] = e * Math.cos(t * hz[i] * 6.283); live = true; } else su.uAmp.value[i] = 0;
    }
    if (Math.abs(press) > 0.0003 || Math.abs(pressV) > 0.002) { for (let i = 0; i < 10; i++) { pressV += (-420 * press - 9 * pressV) * dt / 10; press = clamp(press + pressV * dt / 10, -0.05, 0.05); } live = true; } else { press = 0; pressV = 0; }
    if (intro > 0) { introV += 30 * dt; intro -= introV * dt; if (intro <= 0) { intro = 0; pressV = 1.5; onHit({ tension, v: 4 }); } live = true; }
    if (drop.on) { stepDrop(dt); live = true; }
    ptr.sx += (ptr.x - ptr.sx) * 0.06; ptr.sy += (ptr.y - ptr.sy) * 0.06;
    if (!reduced && !mobile && Math.abs(ptr.x - ptr.sx) + Math.abs(ptr.y - ptr.sy) > 0.002) live = true;
    const more = live || moving; moving = live; if (!dirty && !more) { if (busy && time - lastMove > 0.2) { busy = 0; if (ratio !== full) { setRatio(full); renderer.render(scene, cam); } } return; } // one extra frame so everything ends at rest
    if (dirty || live) { pace(time - lastMove); lastMove = time; } dirty = false; was.copy(bp); place(); if (!lit || was.distanceToSquared(bp) > 1e-7) { renderer.shadowMap.needsUpdate = true; lit = true; } renderer.render(scene, cam); onFrame(s);
  }

  const v = new THREE.Vector3();
  const toScreen = (p) => { v.copy(p).project(cam); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; };
  resize();
  return {
    resize, tick, pointer, dropBall, pluck,
    get portrait() { return portrait; }, get dropping() { return drop.on; }, renderer,
    leave() { last = null; ptr.x = ptr.y = 0; },
    setStory(x) { if (Math.abs(x - s) > 1e-5) { s = x; dirty = true; } },
    setVisible(b) { if (b && !visible) dirty = true; visible = b; },
    setHeadline(l) { headline = l; paintHeadline(); },
    setGrid(g) { grid = g; buildStops(); },
    intro() { if (s < 0.05 && !reduced) { intro = 9; introV = 0; dirty = true; } },
    setTension(t) { tension = t; },
    bedToScreen: (x, y) => toScreen(L2W(x, y)),
    /** Screen position of a floor point as seen from the first screen, whatever the scroll. */
    heroPoint(x, z) { const c = cam.clone(), h = stops[0]; c.position.copy(h.pos); c.quaternion.copy(h.q); c.fov = h.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); v.set(x, 0, z).project(c); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; },
    on(o) { if (o.frame) onFrame = o.frame; if (o.hit) onHit = o.hit; if (o.pluck) onPluck = o.pluck; },
    invalidate() { dirty = true; },
  };
}
