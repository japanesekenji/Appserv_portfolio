/** Shared materials, geometry helpers and the light every still life uses. */
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export { THREE };
export const RED = '#e6111a';

const mat = (o) => new THREE.MeshPhysicalMaterial(o);
export const M = {
  clay: mat({ color: '#ecebe9', roughness: 0.68 }),
  satin: mat({ color: '#f3f3f2', roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3 }),
  paper: mat({ color: '#f7f7f6', roughness: 0.92, side: THREE.DoubleSide }),
  shade: mat({ color: '#d6d6d8', roughness: 0.6 }),
  dark: mat({ color: '#2a2a2d', roughness: 0.45, clearcoat: 0.3 }),
  red: mat({ color: RED, roughness: 0.4, clearcoat: 0.55, clearcoatRoughness: 0.22 }),
  gloss: mat({ color: RED, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }),
  metal: mat({ color: '#dcdde0', roughness: 0.26, metalness: 1 }),
  glass: mat({ color: '#ffffff', roughness: 0.02, transmission: 1, ior: 1.46, thickness: 1 }),
};

export function mesh(geometry, material, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}
export const box = (w, h, d, r = 0.04, s = 5) => new RoundedBoxGeometry(w, h, d, s, r);
export const cyl = (r, h, s = 96) => new THREE.CylinderGeometry(r, r, h, s);
export const lathe = (pts, s = 128) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), s);
export const group = (...c) => {
  const g = new THREE.Group();
  g.add(...c.flat());
  return g;
};
export function at(obj, x, y, z, ry = 0) {
  obj.position.set(x, y, z);
  obj.rotation.y = ry;
  return obj;
}

/** Rounded polyline as a lathe profile, so every turned object has soft edges. */
export function soft(points, radius = 0.05, steps = 6) {
  const out = [];
  points.forEach((p, i) => {
    const a = points[i - 1], b = points[i + 1];
    if (!a || !b) return out.push(p);
    const P = new THREE.Vector2(...p), A = new THREE.Vector2(...a).sub(P), B = new THREE.Vector2(...b).sub(P);
    const r = Math.min(p[2] ?? radius, A.length() * 0.49, B.length() * 0.49);
    const s = A.setLength(r).add(P), e = B.setLength(r).add(P);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, u = 1 - t;
      out.push([u * u * s.x + 2 * u * t * P.x + t * t * e.x, u * u * s.y + 2 * u * t * P.y + t * t * e.y]);
    }
  });
  return out;
}

/** A canvas texture drawn in a w×h unit space at the given pixel density. */
export function print(w, h, draw, density = 512) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * density);
  c.height = Math.round(h * density);
  const g = c.getContext('2d');
  g.scale(density, density);
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const label = (map, extra = {}) => mat({ map, roughness: 0.85, ...extra });

// ---- the AppServ mark, in the units of the logo file (height 100) ----
export const STAR = [[61.57, 0], [62.93, 6.17], [69.02, 7.84], [62.85, 9.2], [61.18, 15.3], [59.83, 9.12], [53.73, 7.46], [59.9, 6.1]];
const flip = (pts, s, cx) => pts.map(([x, y]) => new THREE.Vector2((x - cx) * s, (100 - y) * s));
export function markShapes(s = 0.03, cx = 44) {
  const left = new THREE.Shape(flip([[30.54, 15.35], [57.1, 15.35], [44.1, 45.86], [23.41, 100], [0, 100]], s, cx));
  const right = new THREE.Shape();
  const p = (x, y) => [(x - cx) * s, (100 - y) * s];
  right.moveTo(...p(57.75, 16.2));
  right.lineTo(...p(88.02, 100));
  right.lineTo(...p(47.13, 100));
  right.absellipse(...p(47.13, 88.755), 11.81 * s, 11.25 * s, -Math.PI / 2, Math.PI / 2, true);
  right.lineTo(...p(55.87, 77.51));
  right.lineTo(...p(48.06, 55.79));
  right.closePath();
  return { left, right, star: new THREE.Shape(flip(STAR, s, cx)) };
}
export function starShape(size = 1) {
  const c = [61.375, 7.65], k = size / 15.3;
  return new THREE.Shape(STAR.map(([x, y]) => new THREE.Vector2((x - c[0]) * k, (c[1] - y) * k)));
}
export const extrude = (shape, depth, bevel = 0.03, seg = 5) =>
  new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 72 }).translate(0, 0, -(depth / 2 - bevel));

/** The star as a cut stone: eight outline points and a ridge that rises to the middle on both faces. */
export function facetStar(size = 1, depth = 0.3) {
  const c = [61.375, 7.65], s = size / 15.3, ring = STAR.map(([x, y]) => [(x - c[0]) * s, (c[1] - y) * s, 0]), pos = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % 8];
    pos.push(...p, ...[0, 0, depth / 2], ...q, ...q, ...[0, 0, -depth / 2], ...p);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals();
  return g;
}

/** Draws the star in a 2D canvas, for printed labels. */
export function inkStar(g, x, y, size, color = RED) {
  g.fillStyle = color;
  g.beginPath();
  STAR.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](x + ((px - 61.375) / 15.3) * size, y + ((py - 7.65) / 15.3) * size));
  g.fill();
}
export function barcode(g, x, y, w, h, seed = 7) {
  let n = seed, cx = x;
  g.fillStyle = '#2a2a2d';
  while (cx < x + w) {
    n = (n * 16807) % 2147483647;
    const bw = (0.006 + (n % 4) * 0.005) * (w / 0.42);
    if (n % 2) g.fillRect(cx, y, Math.min(bw, x + w - cx), h);
    cx += bw;
  }
}

/** Small seeded random, so every render of a scene is the same picture. */
export function rng(seed = 1) {
  let n = seed;
  return () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
}

/** A seamless white sweep: floor, curve, wall. */
export function sweep({ depth = 3.4, radius = 1.4, color = '#f3f3f3' } = {}) {
  const prof = [[14, 0], [-depth, 0]];
  for (let i = 1; i <= 40; i++) {
    const a = (i / 40) * (Math.PI / 2);
    prof.push([-depth - Math.sin(a) * radius, radius - Math.cos(a) * radius]);
  }
  prof.push([-depth - radius, 26]);
  const W = 60, pos = [], idx = [];
  prof.forEach(([z, y], i) => {
    pos.push(-W, y, z, W, y, z);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat({ color, roughness: 0.95, side: THREE.DoubleSide }));
}

/**
 * Late-morning sun through a capiz window: a small bright disk behind a lattice of thin bars, whose square
 * panes fall across the scene. The lattice faces the sun and is rolled a little so the panes read as light.
 */
export function capizSun(scene, { from = [-7.5, 8.5, 8], to = [0.2, 0.9, 0], cell = 0.37, bar = 0.045, reach = 0.3, size = 0.13, power = 17500, roll = 0.32, panes = 11, frame = 0.12, every = 4 } = {}) {
  const S = new THREE.Vector3(...from), T = new THREE.Vector3(...to);
  const tune = new URLSearchParams(location.search).get('sun');
  const sun = new THREE.RectAreaLight('#fff9f2', tune ? Number(tune) : power, size, size);
  sun.isCircular = true;
  sun.position.copy(S);
  sun.lookAt(T);
  sun.visibleToCameraRays = false;
  scene.add(sun);
  const lat = new THREE.Group();
  const span = cell * panes;
  for (let i = 0; i <= panes; i++) {
    const o = -span / 2 + i * cell, w = i % every === 0 ? frame : bar;
    lat.add(mesh(new THREE.BoxGeometry(w, span + 0.1, 0.03), M.dark, [o, 0, 0]), mesh(new THREE.BoxGeometry(span + 0.1, w, 0.03), M.dark, [0, o, 0]));
  }
  lat.position.lerpVectors(S, T, reach);
  lat.lookAt(S);
  lat.rotateZ(roll);
  scene.add(lat);
  return { sun, lat };
}
