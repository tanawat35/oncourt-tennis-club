// Geometry shared by the live scene and the light baker. 1 local unit = 10 cm; the racquet lies in the XY plane.
import * as THREE from 'three';

export const HEAD = { A: 1.36, B: 1.74, N: 2.3 };
export const NM = 18, NC = 20, DX = 0.128, DY = 0.15; // 18 × 20 pattern, 17 × 19 gaps
export const BALL_R = 0.335;
// Fixed pose. The floor light is baked for it: change it and the bake must run again.
export const POSE = { scale: 1.94, rot: [-Math.PI / 2 + 0.16, -0.16, 0.62], pos: [3.5, 1.7, -0.3] };
export const KEY = { dir: [-0.78, 1, -0.42], color: '#fff1dc', soft: 0.03, intensity: 4.3 };
export const LIGHT_RECT = { x: -5, z: -7, w: 17, h: 17 }; // floor area covered by the baked texture

const TAU = Math.PI * 2;
export function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const hoop = (t) => {
  const c = Math.cos(t), s = Math.sin(t);
  const r = (Math.abs(c / HEAD.A) ** HEAD.N + Math.abs(s / HEAD.B) ** HEAD.N) ** (-1 / HEAD.N);
  return new THREE.Vector3(c * r, s * r, 0);
};
const K = 1.05; // strings run on into the frame
const reachY = (x) => HEAD.B * K * (1 - Math.abs(x / HEAD.A / K) ** HEAD.N) ** (1 / HEAD.N);
const reachX = (y) => HEAD.A * K * (1 - Math.abs(y / HEAD.B / K) ** HEAD.N) ** (1 / HEAD.N);

function sweep(pt, n, closed, w, h, bev = 0.045, taper = null) {
  const prof = [], m = 6;
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    for (let i = 0; i <= m; i++) { const a = ((a0 + i / m) * Math.PI) / 2; prof.push([sx * (w / 2 - bev) + Math.cos(a) * bev, sy * (h / 2 - bev) + Math.sin(a) * bev]); }
  }
  const pos = [], idx = [], P = prof.length, up = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = pt(t), e = 1e-3;
    const tan = pt(closed ? t + e : Math.min(1, t + e)).sub(pt(closed ? t - e : Math.max(0, t - e))).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const k = taper ? taper(t) : 1;
    for (const [a, b] of prof) pos.push(p.x + side.x * a * k, p.y + side.y * a * k, p.z + b * (0.4 + 0.6 * k));
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < P; j++) { const a = i * P + j, b = i * P + ((j + 1) % P); idx.push(a, a + P, b, b, a + P, b + P); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function frameParts() {
  const arm = (s) => sweep((u) => new THREE.Vector3(s * (0.82 * (1 - u) ** 1.35 * (1 + 0.35 * u) + 0.125), -1.4 - 1.7 * u, 0), 90, false, 0.12, 0.23, 0.045, (u) => 0.35 + 0.65 * Math.min(1, u / 0.1));
  const shaft = new THREE.CylinderGeometry(0.165, 0.185, 2.6, 8); shaft.translate(0, -4.3, 0);
  return [
    [sweep((t) => hoop(t * TAU).multiplyScalar(1.045), 240, true, 0.115, 0.235), 'ivory'],
    [arm(-1), 'ivory'], [arm(1), 'ivory'],
    [sweep((t) => hoop(t * TAU).multiplyScalar(0.998), 240, true, 0.03, 0.07, 0.012), 'dark'],
    [sweep((t) => hoop(Math.PI * (0.24 + 0.52 * t)).multiplyScalar(1.092), 90, false, 0.03, 0.16, 0.012), 'dark'],
    ...[-0.18, 1.02].map((a) => [sweep((t) => hoop(Math.PI * (a + t * 0.16)).multiplyScalar(1.046), 40, false, 0.119, 0.239, 0.045), 'navy']),
    [shaft, 'dark'],
  ];
}

/** Every string in one geometry. `aS` = (string index, position along the string 0..1) for the vibration shader. */
export function stringGeometry(seg = 150, sides = 6, r = 0.0098) {
  const pos = [], nor = [], aS = [], idx = [], weave = 0.0066;
  const tube = (id, len, at) => {
    const base = pos.length / 3;
    for (let k = 0; k <= seg; k++) {
      const u = k / seg, p = at(-len + 2 * len * u), q = at(-len + 2 * len * u + 0.002);
      const t = q.clone().sub(p).normalize(), side = new THREE.Vector3(-t.y, t.x, 0).normalize(), up = new THREE.Vector3().crossVectors(t, side);
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * TAU, n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
        pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); nor.push(n.x, n.y, n.z); aS.push(id, u);
      }
    }
    for (let k = 0; k < seg; k++) for (let j = 0; j < sides; j++) { const a = base + k * sides + j, b = base + k * sides + ((j + 1) % sides); idx.push(a, b, a + sides, b, b + sides, a + sides); }
  };
  for (let i = 0; i < NM; i++) { const x = (i - (NM - 1) / 2) * DX; tube(i, reachY(x), (y) => new THREE.Vector3(x, y, weave * Math.sin((y / DY + 0.5) * Math.PI) * (i % 2 ? 1 : -1))); }
  for (let j = 0; j < NC; j++) { const y = (j - (NC - 1) / 2) * DY; tube(NM + j, reachX(y), (x) => new THREE.Vector3(x, y, -weave * Math.sin((x / DX + 0.5) * Math.PI) * (j % 2 ? 1 : -1))); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 2)); g.setIndex(idx);
  return g;
}

/** How far the bed sinks at (x, y) when the ball presses at (bx, by). Mirrored in the vertex shader. */
export function dentAt(x, y, bx, by, depth) {
  const e = Math.max(0, 1 - (x / HEAD.A) ** 2 - (y / HEAD.B) ** 2), c = 0.17, d = Math.hypot(x - bx, y - by);
  return -depth * Math.exp(-(Math.sqrt(d * d + c * c) - c) * 1.9) * Math.min(1, e * 2.6);
}

export function poseGroup(g) { g.scale.setScalar(POSE.scale); g.rotation.set(...POSE.rot); g.position.set(...POSE.pos); g.updateMatrixWorld(true); return g; }

export function ball(fibres, rad = BALL_R) {
  const G = new THREE.Group(), R = mulberry(3), seam = [], v = new THREE.Vector3();
  for (let i = 0; i < 360; i++) { const t = (i / 360) * TAU; seam.push(new THREE.Vector3(Math.cos(t) * 3 + Math.cos(3 * t), Math.sin(t) * 3 - Math.sin(3 * t), 2 * Math.sqrt(3) * Math.sin(2 * t)).normalize()); }
  const toSeam = (n) => { let m = 9; for (let i = 0; i < 360; i += 3) { const d = n.distanceToSquared(seam[i]); if (d < m) m = d; } return Math.sqrt(m); };
  const core = new THREE.SphereGeometry(rad, 110, 84), pa = core.attributes.position, col = [];
  const felt = new THREE.Color('#cfe02a'), rubber = new THREE.Color('#e9e8dc');
  for (let i = 0; i < pa.count; i++) {
    v.fromBufferAttribute(pa, i).normalize();
    const s = THREE.MathUtils.smoothstep(toSeam(v), 0.045, 0.085);
    v.multiplyScalar(rad * (1 - 0.028 * (1 - s))); pa.setXYZ(i, v.x, v.y, v.z);
    const c = rubber.clone().lerp(felt, s); col.push(c.r, c.g, c.b);
  }
  core.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); core.computeVertexNormals();
  const m = new THREE.Mesh(core, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.8 })); m.castShadow = m.receiveShadow = true; G.add(m);
  // felt: short stiff fibres, normals follow the sphere so the ball shades as one soft surface
  const k0 = Math.sqrt(70000 / fibres), fg = new THREE.ConeGeometry(0.0016 * k0, 0.036, 3, 1, true); fg.translate(0, 0.012, 0);
  const fn = fg.attributes.normal; for (let i = 0; i < fn.count; i++) fn.setXYZ(i, fn.getX(i) * 0.35, 0.94, fn.getZ(i) * 0.35);
  const im = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.8 }), fibres), o = new THREE.Object3D(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  for (let k = 0; k < fibres;) {
    v.set(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); const l = v.length(); if (l > 1 || l < 0.1) continue; v.divideScalar(l);
    if (toSeam(v) < 0.078) continue;
    o.position.copy(v).multiplyScalar(rad * 0.997);
    o.quaternion.setFromUnitVectors(Y, v.clone().add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(1.7)).normalize());
    o.scale.setScalar(0.6 + R() * 0.8); o.updateMatrix(); im.setMatrixAt(k, o.matrix); im.setColorAt(k, c.set('#d3e531').offsetHSL((R() - 0.5) * 0.02, 0, (R() - 0.5) * 0.1)); k++;
  }
  im.receiveShadow = true; G.add(im);
  return G;
}
