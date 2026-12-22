/** The still lifes. White clay, one red thing, light through a capiz window. Units are loose decimetres. */
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import fontUrl from '../../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-ext-wght-normal.woff2?url';
import fontLatin from '../../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wght-normal.woff2?url';
import { at, barcode, box, capizSun, cyl, extrude, facetStar, group, inkStar, label, lathe, M, markShapes, mesh, print, RED, rng, soft, starShape, sweep, THREE } from './kit.js';

await Promise.all([[fontLatin, 'U+0000-00FF,U+2000-206F'], [fontUrl, 'U+0100-02FF,U+20A0-20C0']].map(async ([url, unicodeRange]) => {
  document.fonts.add(await new FontFace('Mona', `url(${url})`, { weight: '200 900', unicodeRange }).load());
}));
const INK = '#29292c', GREY = '#a9a9ae', RULE = '#cfcfd3';

// ---- wholesaler --------------------------------------------------------------------------------------------------

/** A filled sack lying down: a pillow with a sewn hem at both ends and a little sag. */
export function sack(L, W, T, seed, nu = 88, nv = 60) {
  const r = rng(seed), ph = [r() * 6, r() * 6, r() * 6], pos = [], uv = [], idx = [];
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = (i / nu) * 2 - 1, v = (j / nv) * 2 - 1;
      const hem = Math.min(1, Math.max(0, (1 - Math.abs(u)) / 0.05));
      const uu = Math.min(1, Math.abs(u) / 0.95);
      const t = Math.pow(1 - Math.pow(uu, 4.5), 0.52) * Math.pow(1 - Math.pow(Math.abs(v), 3), 0.5) * (hem > 0 ? 1 : 0);
      const wr = 0.022 * Math.sin(u * 9 + ph[0] + v * 3) * Math.pow(uu, 2) + 0.02 * Math.sin(v * 7 + ph[1] + u * 4) + 0.016 * Math.sin(u * 5 - v * 6 + ph[2]);
      const y = side * ((T / 2) * t + wr * t) + (side > 0 ? 0.008 : -0.008);
      const pinch = 1 - 0.1 * Math.pow(uu, 6) * (1 - Math.abs(v)) - 0.05 * (1 - Math.pow(Math.abs(v), 2)) * 0;
      pos.push((u * L) / 2 * (1 - 0.025 * Math.cos(v * 3)), Math.max(-T * 0.44, y), ((v * W) / 2) * (0.97 + 0.03 * t) * pinch);
      uv.push((u + 1) / 2, 1 - (v + 1) / 2);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      side > 0 ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** An open rice sack with a rolled rim, a heap of grains and a price card on a stick. */
export function openSack(price) {
  const H = 1.42, N = 160, V = 60, pos = [], uv = [], idx = [];
  const wob = (a, y) => 0.022 * Math.sin(a * 5 + y * 3) + 0.016 * Math.sin(a * 9 - y * 5) + 0.012 * Math.sin(a * 14 + y * 8);
  for (let j = 0; j <= V; j++) for (let i = 0; i <= N; i++) {
    const y = j / V, a = (i / N) * Math.PI * 2;
    const r = 0.86 + 0.11 * Math.sin(Math.PI * Math.pow(y, 0.8)) - 0.16 * Math.pow(1 - y, 7) + wob(a, y * 4) * Math.sin(Math.PI * Math.min(1, y * 1.05));
    const sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 2.7) + Math.pow(Math.abs(Math.sin(a)), 2.7), 1 / 2.7);
    pos.push(Math.cos(a) * r * sq, y * H, Math.sin(a) * r * sq * 0.86);
    uv.push(1 - ((i / N + 0.25) % 1), y);
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  body.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  body.setIndex(idx);
  body.computeVertexNormals();
  // rolled rim
  const rimPts = [];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2, sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 2.7) + Math.pow(Math.abs(Math.sin(a)), 2.7), 1 / 2.7), r = 0.87 + 0.02 * Math.sin(a * 6);
    rimPts.push(new THREE.Vector3(Math.cos(a) * r * sq, H - 0.03 + 0.025 * Math.sin(a * 4 + 1), Math.sin(a) * r * sq * 0.86));
  }
  const rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 260, 0.105, 18, true);
  // grains over a smooth heap
  const heap = (x, z) => H - 0.05 + 0.4 * Math.pow(Math.max(0, 1 - (x * x) / 0.8 - (z * z) / 0.58), 0.8);
  const r = rng(11), grain = new THREE.SphereGeometry(1, 7, 5), list = [], m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), e = new THREE.Euler();
  while (list.length < 5200) {
    const x = (r() * 2 - 1) * 0.88, z = (r() * 2 - 1) * 0.76;
    if ((x * x) / 0.77 + (z * z) / 0.56 > 1) continue;
    e.set((r() - 0.5) * 1.3, r() * 6.3, (r() - 0.5) * 1.3);
    m4.compose(new THREE.Vector3(x, heap(x, z) + 0.006 + r() * 0.012, z), qn.setFromEuler(e), new THREE.Vector3(0.034, 0.0125, 0.0125));
    list.push(grain.clone().applyMatrix4(m4));
  }
  const under = new THREE.CircleGeometry(0.93, 72).rotateX(-Math.PI / 2);
  const up = under.attributes.position;
  for (let i = 0; i < up.count; i++) up.setXYZ(i, up.getX(i), 0, up.getZ(i) * 0.84);
  const dome = new THREE.PlaneGeometry(1.76, 1.52, 60, 60).rotateX(-Math.PI / 2), dp = dome.attributes.position;
  for (let i = 0; i < dp.count; i++) dp.setY(i, heap(dp.getX(i), dp.getZ(i)) - 0.008);
  dome.computeVertexNormals();
  const rice = new THREE.MeshPhysicalMaterial({ color: '#f6f4ef', roughness: 0.55, side: THREE.DoubleSide });
  const face = print(2, 1, (g) => {
    g.fillStyle = '#eeedea'; g.fillRect(0, 0, 2, 1);
    g.fillStyle = INK; g.textAlign = 'center';
    g.font = "800 0.19px Mona"; g.fillText('BIGAS', 1, 0.52);
    g.font = "600 0.062px Mona"; g.fillText('25 KG', 1, 0.63);
    g.fillRect(0.8, 0.69, 0.4, 0.008);
    inkStar(g, 1, 0.245, 0.13, INK);
  }, 1024);
  const cardW = 0.86, cardH = 0.6;
  const card = print(cardW, cardH, (g) => {
    g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, 9, 9); g.fillStyle = INK; g.textAlign = 'center';
    g.font = '760 0.34px Mona'; g.letterSpacing = '-0.012px'; g.fillText(price, cardW / 2, 0.36);
    g.letterSpacing = '0px'; g.font = '560 0.092px Mona'; g.fillStyle = '#6c6c72'; g.fillText('per kilo', cardW / 2, 0.5);
  }, 900);
  const sign = group(
    mesh(cyl(0.022, 1.25, 20), M.clay, [0, 0.1, -0.03]),
    mesh(box(cardW, cardH, 0.026, 0.012, 3), M.paper, [0, 0.86, 0]),
    mesh(new THREE.PlaneGeometry(cardW - 0.03, cardH - 0.03), label(card), [0, 0.86, 0.0145]),
  );
  sign.position.set(0.02, H + 0.1, -0.12);
  sign.rotation.set(-0.1, 0.05, 0.045);
  return group(
    mesh(body, new THREE.MeshPhysicalMaterial({ map: face, roughness: 0.8, side: THREE.DoubleSide })),
    mesh(rim, M.clay), mesh(dome, rice), mesh(mergeGeometries(list), rice), price ? sign : [],
  );
}

/** Spheres dropped into a round jar and left to settle. */
export function settle(n, R, H, rad, seed) {
  const r = rng(seed), P = Array.from({ length: n }, (_, i) => {
    const a = r() * 6.283, d = Math.sqrt(r()) * (R - rad);
    return new THREE.Vector3(Math.cos(a) * d, rad + (i / n) * H * 1.7, Math.sin(a) * d);
  });
  const D = new THREE.Vector3();
  for (let s = 0; s < 900; s++) {
    for (const p of P) p.y -= 0.006;
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const q = D.subVectors(P[i], P[j]), l = q.length();
        if (l < rad * 2 && l > 1e-6) { q.multiplyScalar((rad * 2 - l) / l / 2); P[i].add(q); P[j].sub(q); }
      }
      for (const p of P) {
        const d = Math.hypot(p.x, p.z);
        if (d > R - rad) { p.x *= (R - rad) / d; p.z *= (R - rad) / d; }
        if (p.y < rad) p.y = rad;
      }
    }
  }
  return P;
}

export function garapon() {
  const g = lathe(soft([[0, 0], [0.62, 0, 0.12], [0.74, 0.3, 0.3], [0.74, 1.02, 0.3], [0.5, 1.32, 0.14], [0.5, 1.5, 0.02], [0.455, 1.5, 0.02], [0.455, 1.3, 0.14], [0.695, 1.0, 0.3], [0.695, 0.3, 0.3], [0.58, 0.06, 0.12], [0, 0.06]], 0.05, 10), 160);
  const lid = lathe(soft([[0, 1.72], [0.02, 1.72], [0.53, 1.72, 0.07], [0.565, 1.4, 0.03], [0.52, 1.4, 0.01], [0.5, 1.52, 0.01], [0, 1.52]].reverse(), 0.04, 6), 160);
  const candy = new THREE.SphereGeometry(0.112, 40, 28), r = rng(5), sweet = new THREE.MeshPhysicalMaterial({ color: '#fbfaf8', roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.15 });
  return group(
    mesh(g, M.glass), mesh(lid, M.red),
    settle(104, 0.68, 0.95, 0.113, 9).map((p) => mesh(candy, r() < 0.12 ? M.red : sweet, [p.x, p.y + 0.066, p.z])),
  );
}

export function bottleCrate() {
  const W = 2.05, D = 1.45, H = 0.92, g = new THREE.Group();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(box(0.13, H, 0.13, 0.03), M.clay, [(sx * (W - 0.13)) / 2, H / 2, (sz * (D - 0.13)) / 2]));
  for (const y of [0.15, 0.46, 0.77]) {
    for (const s of [-1, 1]) g.add(mesh(box(W, 0.2, 0.07, 0.025), M.clay, [0, y, (s * (D + 0.03)) / 2]), mesh(box(0.07, 0.2, D, 0.025), M.clay, [(s * (W + 0.03)) / 2, y, 0]));
  }
  g.add(mesh(box(W, 0.06, D, 0.02), M.clay, [0, 0.05, 0]));
  const bottle = lathe(soft([[0, 0], [0.165, 0, 0.03], [0.165, 0.62, 0.16], [0.066, 0.98, 0.14], [0.06, 1.22, 0.02], [0.074, 1.24, 0.01], [0.074, 1.29, 0.01], [0, 1.29]], 0.03, 8), 72);
  const cap = cyl(0.082, 0.07, 40);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const x = (i - 1.5) * 0.45, z = (j - 1) * 0.43;
    g.add(mesh(bottle, M.satin, [x, 0.08, z]), mesh(cap, M.shade, [x, 1.4, z]));
  }
  return g;
}

function wholesaler({ scene }) {
  scene.add(sweep());
  capizSun(scene, { roll: 0.26 });
  const stack = group(at(mesh(sack(2.9, 1.75, 0.74, 3), M.clay), 0, 0.33, 0, 0.03), at(mesh(sack(2.85, 1.72, 0.72, 8), M.clay), 0.05, 0.93, 0.02, -0.05), at(mesh(sack(2.8, 1.7, 0.7, 21), M.clay), -0.04, 1.52, -0.02, 0.06));
  const candy = new THREE.SphereGeometry(0.112, 40, 28);
  scene.add(
    at(stack, 2.45, 0, -1.55, -0.2),
    at(bottleCrate(), -2.15, 0, -0.95, 0.3),
    at(openSack('₱52'), 0.78, 0, 0.1, -0.12),
    at(garapon(), -0.95, 0, 1.05, 0.2),
    mesh(candy, M.red, [-1.98, 0.112, 1.55]), mesh(candy, M.satin, [-2.3, 0.112, 1.25]), mesh(candy, M.satin, [0.12, 0.112, 1.72]),
  );
  return { eye: [-0.6, 3.1, 12.2], target: [-0.02, 1.02, 0], focus: [-0.9, 1, 1.6], fov: 25, fStop: 2.6 };
}

// ---- clinic ------------------------------------------------------------------------------------------------------

function ridgedCap(r, h, n = 56) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n * 6; i++) {
    const a = (i / (n * 6)) * Math.PI * 2, q = r + 0.012 * Math.cos(a * n);
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
  }
  return extrude(s, h, 0.03, 5).rotateX(-Math.PI / 2);
}

export function pillBottle() {
  const body = lathe(soft([[0, 0], [0.56, 0, 0.09], [0.56, 1.28, 0.16], [0.42, 1.44, 0.05], [0.42, 1.6, 0.01], [0, 1.6]], 0.05, 10), 160);
  const art = print(1.5, 0.88, (g) => {
    g.fillStyle = '#fcfcfb'; g.fillRect(0, 0, 2, 2);
    inkStar(g, 0.21, 0.2, 0.17, RED);
    g.fillStyle = INK; g.font = '760 0.125px Mona'; g.fillText('Rx', 0.36, 0.245);
    g.fillStyle = RULE; for (const [y, w] of [[0.4, 1.25], [0.49, 1.25], [0.58, 0.95]]) g.fillRect(0.13, y, w, 0.018);
    barcode(g, 0.13, 0.67, 0.44, 0.12, 31);
    g.fillStyle = GREY; g.fillRect(1.0, 0.71, 0.38, 0.018); g.fillRect(1.0, 0.77, 0.26, 0.018);
  }, 1100);
  const arc = 1.5 / 0.566;
  const wrap = new THREE.CylinderGeometry(0.5665, 0.5665, 0.88, 120, 1, true, -arc / 2, arc);
  return group(mesh(body, M.satin), mesh(wrap, label(art, { roughness: 0.6 }), [0, 0.68, 0]), mesh(ridgedCap(0.49, 0.42), M.satin, [0, 1.76, 0]));
}

export function capsule(a, b, r = 0.2, len = 0.62) {
  const half = (R, l) => lathe([[0, -0.0001], ...Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * (Math.PI / 2); return [R * Math.cos(t), l + R * Math.sin(t)]; })].map(([x, y], i) => (i ? [Math.max(x, 0), y] : [R, 0])), 96);
  const g = group(mesh(half(r, len / 2), a), mesh(half(r * 0.955, len / 2 + 0.03), b, [0, 0.02, 0], [Math.PI, 0, 0]));
  g.rotation.z = Math.PI / 2;
  return group(g);
}

function blister() {
  const g = group(mesh(box(1.75, 0.03, 0.86, 0.012, 3), new THREE.MeshPhysicalMaterial({ color: '#e9e9eb', roughness: 0.36, metalness: 0.55 })));
  const dome = new THREE.SphereGeometry(0.15, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) g.add(mesh(dome, M.satin, [(i - 2) * 0.33, 0.014, (j - 0.5) * 0.4]));
  return g;
}

export function clipboard() {
  const W = 1.95, H = 2.65;
  const art = print(1.72, 2.26, (g) => {
    g.fillStyle = '#fdfdfc'; g.fillRect(0, 0, 9, 9);
    inkStar(g, 0.22, 0.24, 0.17, INK);
    g.fillStyle = INK; g.fillRect(0.37, 0.18, 0.56, 0.035); g.fillStyle = GREY; g.fillRect(0.37, 0.25, 0.36, 0.024);
    g.fillStyle = RULE;
    for (let i = 0; i < 9; i++) { const y = 0.5 + i * 0.135; g.fillRect(0.13, y + 0.075, 1.46, 0.0065); g.fillRect(0.13, y, 0.34 + ((i * 37) % 5) * 0.09, 0.026); g.fillRect(1.3, y, 0.29, 0.026); }
    g.strokeStyle = INK; g.lineWidth = 0.016; g.lineJoin = 'round'; g.beginPath();
    [[0.13, 1.98], [0.42, 1.98], [0.5, 1.88], [0.58, 2.06], [0.66, 1.78], [0.75, 2.02], [0.82, 1.98], [1.59, 1.98]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke();
  }, 760);
  const clip = group(mesh(box(0.72, 0.24, 0.1, 0.045), M.metal, [0, 0, 0.06]), mesh(box(0.36, 0.2, 0.08, 0.035), M.metal, [0, 0.15, 0.05]));
  clip.position.set(0, H / 2 - 0.12, 0.04);
  return group(mesh(box(W, H, 0.07, 0.034), M.clay), mesh(box(1.76, 2.3, 0.02, 0.006, 2), M.paper, [0, -0.1, 0.046]), mesh(new THREE.PlaneGeometry(1.72, 2.26), label(art), [0, -0.1, 0.0575]), clip);
}

function stethoscope() {
  const V = (x, z, y = 0.075) => new THREE.Vector3(x, y, z);
  const tube = (pts, r, seg = 260) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), seg, r, 24);
  const rubber = new THREE.MeshPhysicalMaterial({ color: '#c3c3c7', roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const Y = [0.0, 0.0];
  return group(
    mesh(tube([V(-1.05, 1.9), V(-1.5, 1.62), V(-1.72, 1.0), V(-1.42, 0.42), V(-0.78, 0.18), V(...Y)], 0.075), rubber),
    mesh(tube([V(...Y), V(0.34, 0.12), V(0.78, 0.4), V(1.02, 0.86)], 0.066), rubber), mesh(tube([V(...Y), V(0.36, -0.12), V(0.9, -0.2), V(1.36, 0.06)], 0.066), rubber),
    mesh(tube([V(1.0, 0.82), V(1.12, 1.2), V(0.98, 1.62), V(0.72, 1.84)], 0.034), M.metal), mesh(tube([V(1.33, 0.04), V(1.72, 0.42), V(1.78, 0.94), V(1.56, 1.26)], 0.034), M.metal),
    mesh(new THREE.SphereGeometry(0.075, 32, 20), rubber, [0.69, 0.075, 1.87]), mesh(new THREE.SphereGeometry(0.075, 32, 20), rubber, [1.53, 0.075, 1.3]),
    mesh(lathe(soft([[0, 0], [0.3, 0, 0.03], [0.32, 0.07, 0.03], [0.24, 0.12, 0.05], [0.12, 0.17, 0.05], [0.12, 0.28, 0.03], [0, 0.28]], 0.03, 6), 96), M.metal, [-0.82, 0.0, 2.02]),
  );
}

function clinic({ scene }) {
  scene.add(sweep());
  capizSun(scene, { roll: 0.3, from: [-7, 8.8, 8.4] });
  const board = at(clipboard(), 1.95, 1.3, -1.15, -0.34);
  board.rotation.order = 'YXZ'; board.rotation.x = -0.17;
  const carton = group(mesh(box(1.7, 1.25, 1.0, 0.03), M.clay, [0, 0.625, 0]), mesh(box(1.3, 0.62, 0.85, 0.03), M.satin, [-0.12, 1.56, -0.02], [0, 0.12, 0]));
  const pack = at(blister(), 1.55, 0.16, 1.32, -0.38);
  pack.rotation.order = 'YXZ'; pack.rotation.x = 0.0; pack.position.y = 0.016;
  const c1 = at(capsule(M.red, M.satin, 0.235, 0.72), -0.28, 0.236, 1.86, 0.42), c2 = at(capsule(M.satin, M.shade, 0.17, 0.52), 0.78, 0.171, 2.02, -0.7);
  scene.add(board, at(carton, -1.05, 0, -1.55, 0.28), at(pillBottle(), 0.0, 0, 0.15, 0.1), pack, c1, c2, at(stethoscope(), -1.42, 0, -0.42, 0.12));
  return { eye: [-0.3, 3.35, 12], target: [0.02, 0.98, 0], focus: [0, 1, 0.75], fov: 25, fStop: 2.6 };
}

// ---- distributor -------------------------------------------------------------------------------------------------

export function carton(w, h, d, material, { tag = true } = {}) {
  const tape = new THREE.MeshPhysicalMaterial({ color: material === M.red ? '#f3f3f2' : '#dcdcde', roughness: 0.4, clearcoat: 0.3 });
  const g = group(mesh(box(w, h, d, 0.022, 4), material, [0, h / 2, 0]), mesh(box(0.13, 0.006, d + 0.008, 0.002, 1), tape, [0, h + 0.001, 0]), mesh(box(0.13, h * 0.3, 0.006, 0.002, 1), tape, [0, h * 0.85, d / 2 + 0.001]), mesh(box(w - 0.02, 0.004, 0.012, 0.001, 1), M.shade, [0, h + 0.004, 0]));
  if (tag) {
    const lw = 0.36, lh = 0.24;
    const art = print(lw, lh, (c) => { c.fillStyle = '#fdfdfc'; c.fillRect(0, 0, 1, 1); barcode(c, 0.03, 0.03, 0.3, 0.1, Math.round(w * 991 + h * 77)); c.fillStyle = INK; c.fillRect(0.03, 0.155, 0.18, 0.016); c.fillStyle = GREY; c.fillRect(0.03, 0.188, 0.26, 0.012); }, 1500);
    g.add(mesh(new THREE.PlaneGeometry(lw, lh), label(art), [w / 2 - lw / 2 - 0.07, 0.07 + lh / 2, d / 2 + 0.0035]));
  }
  return g;
}

export function pallet(w = 2.3, d = 1.5) {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) g.add(mesh(box(w, 0.06, 0.2, 0.012, 3), M.clay, [0, 0.27, (i / 5 - 0.5) * (d - 0.2)]));
  for (const x of [-1, 0, 1]) g.add(mesh(box(0.16, 0.18, d, 0.015, 3), M.clay, [x * (w / 2 - 0.12), 0.15, 0]));
  for (const z of [-1, 0, 1]) g.add(mesh(box(w, 0.05, 0.18, 0.012, 3), M.clay, [0, 0.03, z * (d / 2 - 0.1)]));
  return g;
}

export function truck() {
  const glass = new THREE.MeshPhysicalMaterial({ color: '#55565c', roughness: 0.12, clearcoat: 1 });
  const tyre = new THREE.MeshPhysicalMaterial({ color: '#8d8e94', roughness: 0.75 });
  const prof = (pts, r) => {
    const s = new THREE.Shape(), P = pts.map((p) => new THREE.Vector2(...p));
    P.forEach((p, i) => {
      const a = P.at(i - 1).clone().sub(p).setLength(p.z ?? r).add(p), b = P[(i + 1) % P.length].clone().sub(p).setLength(r).add(p);
      i ? s.lineTo(a.x, a.y) : s.moveTo(a.x, a.y);
      s.quadraticCurveTo(p.x, p.y, b.x, b.y);
    });
    s.closePath();
    return s;
  };
  const W = 1.62, g = new THREE.Group();
  const cab = extrude(prof([[0, 0], [1.28, 0], [1.28, 0.74], [0.98, 1.56], [0, 1.56]], 0.13), W, 0.075, 7);
  g.add(mesh(cab, M.satin, [1.02, 0.46, 0]));
  const dir = Math.atan2(0.82, -0.3) - Math.PI / 2;
  g.add(mesh(box(0.03, 0.66, W - 0.3, 0.014, 4), glass, [1.02 + 1.135, 0.46 + 1.15, 0], [0, 0, dir]));
  for (const s of [-1, 1]) {
    g.add(mesh(extrude(prof([[0.2, 0.78], [1.1, 0.78], [0.9, 1.38], [0.2, 1.38]], 0.07), 0.03, 0.01, 3), glass, [1.02, 0.46, (s * W) / 2]));
    g.add(mesh(box(0.17, 0.03, 0.03, 0.012, 3), M.shade, [1.34, 1.1, s * (W / 2 + 0.012)]));
    g.add(mesh(box(0.07, 0.3, 0.2, 0.03, 4), M.clay, [2.12, 1.52, s * (W / 2 + 0.17)]), mesh(box(0.03, 0.03, 0.2, 0.01, 2), M.clay, [2.09, 1.56, s * (W / 2 + 0.05)]));
    g.add(mesh(cyl(0.115, 0.05, 48), M.metal, [2.31, 0.78, s * 0.56], [0, 0, Math.PI / 2]));
  }
  g.add(mesh(box(0.12, 0.2, W + 0.04, 0.05), M.clay, [2.32, 0.52, 0]), mesh(box(0.02, 0.17, 0.62, 0.008, 2), M.shade, [2.306, 0.79, 0]));
  g.add(mesh(box(4.2, 0.14, 1.1, 0.03), M.shade, [0.0, 0.47, 0]));
  g.add(mesh(box(3.0, 2.0, 1.78, 0.07, 7), M.satin, [-0.56, 1.6, 0]));
  for (const s of [-1, 1]) {
    g.add(mesh(box(2.86, 0.05, 0.03, 0.012, 3), M.clay, [-0.56, 0.7, s * 0.895]), mesh(box(2.86, 0.05, 0.03, 0.012, 3), M.clay, [-0.56, 2.5, s * 0.895]));
    g.add(mesh(extrude(starShape(0.98), 0.05, 0.014, 4), M.red, [-0.56, 1.6, s * 0.905], [0, s < 0 ? Math.PI : 0, 0]));
  }
  const wheel = lathe(soft([[0.2, -0.16], [0.36, -0.16, 0.05], [0.4, -0.1, 0.04], [0.4, 0.1, 0.04], [0.36, 0.16, 0.05], [0.2, 0.16]], 0.05, 6), 96), hub = lathe(soft([[0, 0.1], [0.1, 0.13, 0.02], [0.2, 0.11, 0.03], [0.23, 0.155, 0.01], [0.23, -0.155, 0.01], [0, -0.155]].reverse(), 0.02, 4), 72);
  for (const x of [-1.42, 1.62]) for (const s of [-1, 1]) g.add(mesh(wheel, tyre, [x, 0.4, s * 0.72], [(s * Math.PI) / 2, 0, 0]), mesh(hub, M.satin, [x, 0.4, s * 0.72], [(s * Math.PI) / 2, 0, 0]));
  return g;
}

function distributor({ scene }) {
  scene.add(sweep());
  capizSun(scene, { roll: 0.24, from: [-7.6, 8.8, 7.6], to: [0.2, 1, 0] });
  const load = group(
    pallet(),
    at(carton(1.08, 0.72, 0.7, M.clay), -0.56, 0.3, 0.37), at(carton(1.08, 0.72, 0.7, M.clay), 0.56, 0.3, 0.37, 0.02), at(carton(1.08, 0.72, 0.7, M.clay, { tag: false }), -0.56, 0.3, -0.37), at(carton(1.08, 0.72, 0.7, M.clay, { tag: false }), 0.56, 0.3, -0.37),
    at(carton(1.08, 0.6, 0.72, M.satin), -0.44, 1.03, 0.1, 0.07), at(carton(0.74, 0.5, 0.62, M.clay), 0.62, 1.03, 0.2, -0.2),
    at(carton(0.72, 0.52, 0.56, M.red), -0.36, 1.64, 0.1, 0.26),
  );
  scene.add(at(truck(), -1.32, 0, -0.35, -0.42), at(load, 2.3, 0, 0.75, -0.2), at(carton(0.78, 0.5, 0.6, M.clay), 0.72, 0, 1.92, 0.5));
  return { eye: [-0.2, 3.3, 13.4], target: [0.15, 1.12, 0], focus: [0.6, 1.1, 1.2], fov: 26, fStop: 3.2 };
}

// ---- the mark ----------------------------------------------------------------------------------------------------

export function markGroup(depth = 0.72) {
  const { left, right } = markShapes(0.03);
  return group(mesh(extrude(left, depth, 0.03, 6), M.gloss), mesh(extrude(right, depth, 0.03, 6), M.gloss), mesh(facetStar(0.52, 0.26), M.gloss, [(61.375 - 44) * 0.03, (100 - 7.65) * 0.03 + 0.03, 0]));
}
function mark({ scene }) {
  scene.add(sweep());
  capizSun(scene, { roll: 0.28, from: [-6.4, 8.6, 9.6], to: [0.1, 1.2, 0] });
  scene.add(at(markGroup(0.8), 0, 0, 0, -0.5));
  return { eye: [0.2, 2.5, 11.5], target: [0.05, 1.4, 0], focus: [0, 1.4, 0.3], fov: 22, fStop: 3.4 };
}

/** The mark off to the right, with open floor on the left for a headline. */
function banner(ctx) {
  mark(ctx);
  return { eye: [-2.1, 2.45, 11.5], target: [-2.35, 1.42, 0], focus: [0, 1.4, 0.3], fov: 22, fStop: 3.4 };
}

/** 2.7 to 1, for a Facebook cover: the mark stays inside the middle two thirds, which is all a phone shows. */
function cover(ctx) {
  mark(ctx);
  return { eye: [-1.88, 2.45, 11.5], target: [-2.13, 1.42, 0], focus: [0, 1.4, 0.3], fov: 22, fStop: 3.4 };
}

/** 5.9 to 1, for a LinkedIn cover: the page's own logo hides the left quarter, so the mark stands far to the right. */
function strip(ctx) {
  mark(ctx);
  return { eye: [-5.6, 2.3, 10.9], target: [-5.8, 1.52, 0], focus: [0, 1.4, 0.3], fov: 20.5, fStop: 3.4 };
}

export const scenes = { wholesaler, clinic, distributor, mark, banner, cover, strip };

