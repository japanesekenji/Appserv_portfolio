/**
 * The camera. A pose says which point is in the middle of the picture, how tall the picture is there, and from where it
 * is seen. `rot` 0 keeps the camera square to the wall and moves the picture with lens shift, the way architecture is
 * photographed, so walls and shelves stay upright. `rot` 1 turns the camera to look at the point.
 */
import { THREE } from './engine.js';
import { inOut, mix, ramp, smooth } from './ease.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const pose = (x, y, z, h, { ox = 0, oy = 0, rot = 0, fov = 22, lens = 0.02, focus = 0, roll = 0 } = {}) => ({ x, y, z, h: Math.log(h), ox, oy, rot, fov, lens, focus, roll });
const KEYS = ['x', 'y', 'z', 'h', 'ox', 'oy', 'rot', 'fov', 'lens', 'focus', 'roll'];

/** Moves through [pose], [pose, from, to, ease], ... Moves may overlap: they add up, so the camera never stops dead. */
export function fly(t, moves) {
  const out = { ...moves[0][0] };
  for (let i = 1; i < moves.length; i++) {
    const [p, a, b, ease = smooth] = moves[i], k = ease(ramp(t, a, b)), q = moves[i - 1][0];
    if (k > 0) for (const n of KEYS) out[n] += (p[n] - q[n]) * k;
  }
  return out;
}

/** Turns a pose into what the renderer needs. */
export function shoot(p, aspect) {
  const h = Math.exp(p.h), tan = Math.tan((p.fov * Math.PI) / 360), D = h / (2 * tan), P = V(p.x, p.y, p.z), eye = V(p.x + p.ox, p.y + p.oy, p.z + D);
  const f = V(0, 0, -1).lerp(P.clone().sub(eye).normalize(), p.rot).normalize(), R = V(0, 0, 0).crossVectors(f, V(0, 1, 0)).normalize(), U = V(0, 0, 0).crossVectors(R, f), v = P.clone().sub(eye);
  const z = v.dot(f);
  return { eye, at: eye.clone().addScaledVector(f, D), fov: p.fov, focus: z + p.focus, lens: p.lens, roll: p.roll, shift: [v.dot(R) / z / (2 * tan * aspect), v.dot(U) / z / (2 * tan)], w: h * aspect, h, D };
}
export { inOut, mix };
