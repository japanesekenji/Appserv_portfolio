/** The set: a white room with nine small rooms hung on its wall. One unit is about a decimetre. */
import { at, box as fineBox, cyl, extrude, group, lathe, M, mesh, RED, soft } from '../src/kit.js';
import { THREE } from './engine.js';

export const ROOM = { w: 4, h: 3, d: 2.8, t: 0.2 };
export const PITCH = { x: ROOM.w + ROOM.t * 2, y: ROOM.h + ROOM.t * 2 };
/** Underside of the finished cabinet, and where the wall stands. */
export const BASE = 2.3, WALL = -3.5;
/** Where the paper runs through a room, from the middle, and how far back. */
export const LANE = { x: 0.98, z: -1.35, w: 1.1 };

const box = (w, h, d, r = 0.04, s = 4) => fineBox(w, h, d, r, Math.min(s, r > 0.06 ? 5 : r > 0.03 ? 3 : r > 0.012 ? 2 : 1));
const mat = (o, thin) => Object.assign(new THREE.MeshPhysicalMaterial(o), { userData: { thin } });
export const C = {
  ...M,
  wall: mat({ color: '#f1f1f0', roughness: 0.95, side: THREE.DoubleSide }),
  room: mat({ color: '#f1f0ee', roughness: 0.8 }),
  slot: mat({ color: '#3a3a3e', roughness: 0.9 }),
  tin: mat({ color: '#d9dade', roughness: 0.3, metalness: 1 }),
  chrome: mat({ color: '#e6e7ea', roughness: 0.16, metalness: 1 }),
  white: mat({ color: '#f4f3f1', roughness: 0.5, clearcoat: 0.35 }),
  card: mat({ color: '#f5f4f2', roughness: 0.92, side: THREE.DoubleSide }, 0.25),
  pale: mat({ color: '#e3e3e4', roughness: 0.7 }),
  grey: mat({ color: '#c9c9cd', roughness: 0.6 }),
  steel: mat({ color: '#9b9ca2', roughness: 0.5 }),
  ink: mat({ color: '#232326', roughness: 0.5, clearcoat: 0.4 }),
  red: mat({ color: RED, roughness: 0.42, clearcoat: 0.6 }),
  redMatte: mat({ color: RED, roughness: 0.8 }),
  gloss: mat({ color: RED, roughness: 0.24, clearcoat: 1 }),
};
export { at, box, cyl, extrude, group, lathe, mesh, soft, RED };

export function roundRect(w, h, r, x = -w / 2, y = -h / 2, Path = THREE.Shape) {
  const s = new Path();
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** An open white box. Its origin is the middle of the floor at the front edge. `slots`: where paper leaves and enters, floor then ceiling. */
export function room({ slots = [LANE.x, LANE.x] } = {}) {
  const { w, h, d, t } = ROOM, s = roundRect(w + t * 2, h + t * 2, 0.06, -(w / 2 + t), -t);
  s.holes.push(roundRect(w, h, 0.05, -w / 2, 0, THREE.Path));
  const shell = extrude(s, d, 0.022, 4).translate(0, 0, -d / 2);
  const g = group(mesh(shell, C.room), mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.08), C.room, [0, h / 2, -d + 0.05]));
  slots.forEach((x, i) => x !== null && g.add(mesh(new THREE.BoxGeometry(LANE.w + 0.1, 0.012, 0.09), C.slot, [x, i ? h - 0.004 : 0.004, LANE.z])));
  return g;
}

/** Floor, a soft curve, wall: one surface, so there is no line where they meet. */
export function stage({ wall = WALL, radius = 1.25, front = 60, high = 60, half = 90 } = {}) {
  const prof = [[front, 0], [wall + radius, 0]];
  for (let i = 1; i <= 36; i++) { const a = (i / 36) * (Math.PI / 2); prof.push([wall + radius - Math.sin(a) * radius, radius - Math.cos(a) * radius]); }
  prof.push([wall, high]);
  const pos = [], idx = [];
  prof.forEach(([z, y], i) => { pos.push(-half, y, z, half, y, z); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, C.wall);
}
