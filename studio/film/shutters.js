/**
 * Nine roll-up shutters. Each comes down out of the top edge of its room, slat by slat. Together they carry one picture:
 * the working dashboard from the website, which lights up when the last one is down.
 */
import home from './shots/home.png?url';
import { filmMaterial, THREE } from './engine.js';
import { clamp, into, mix, out, ramp, smooth, spring } from './ease.js';
import { BASE, PITCH } from './set.js';

const W = PITCH.x * 3, H = PITCH.y * 3, SLATS = 20, PROFILE = [[0, 0], [0.05, 0.55], [0.14, 0.9], [0.5, 1], [0.86, 0.9], [0.95, 0.55]];
const PANEL = /* glsl */ `
uniform sampler2D map;
uniform float uOn[9], uGrow, uFlat, uLamp;
void main() {
  int cell = int(vM.y + 0.5);
  float on = uOn[cell];
  vec3 n = normalize(vN);
  vec2 uv = vU;
  vec3 ui = texture(map, uv).rgb;
  // the bars of the chart grow out of their baseline, one month after the other
  vec2 q = vec2(uv.x, 1.0 - uv.y) * vec2(1188.0, 918.0);
  if (q.x > 142.0 && q.x < 757.0 && q.y > 528.0 && q.y < 708.6) {
    float month = floor((q.x - 142.0) / 103.0), k = clamp(uGrow * 1.9 - month * 0.16, 0.0, 1.0);
    k = 1.0 - pow(1.0 - k, 3.0);
    if (708.6 - q.y > k * 181.0) ui = vec3(1.0);
  }
  vec3 paint = vec3(0.86, 0.857, 0.85);
  vec3 dark = lit(vP, n, paint, vec4(0.55, 0.0, 0.0, 0.0), 1.0);
  // a printed picture first, then a lamp behind it
  vec3 shown = lit(vP, n, mix(paint, ui * 0.9, min(on * 1.5, 1.0)), vec4(0.6, 0.0, 0.0, 0.0), 1.0);
  float dim = 1.0 - 0.75 * on;
  outColor = vec4(mix(dark, shown, step(0.001, on)) * dim + ui * on * uLamp, 1.0);
  gSoft *= dim; gPaint *= dim;
}`;

export async function createShutters() {
  const map = await new THREE.TextureLoader().loadAsync(home);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true;
  const uniforms = { uOn: { value: new Array(9).fill(0) }, uGrow: { value: 0 }, uLamp: { value: 1.22 } };
  const material = filmMaterial({ map, frag: PANEL, uniforms });
  const rows = [];
  for (let i = 0; i < SLATS; i++) for (const [v, z] of PROFILE) rows.push([(i + v) / SLATS, z]);
  rows.push([1, 0]);
  const n = rows.length, count = 9 * n * 2, pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), uv = new Float32Array(count * 2), mat = new Float32Array(count * 4), col = new Float32Array(count * 3).fill(0.86), idx = [];
  const cells = Array.from({ length: 9 }, (_, i) => [i % 3, 2 - Math.floor(i / 3)]); // left to right, top row first
  cells.forEach(([c, r], k) => rows.forEach(([v], j) => [0, 1].forEach((side) => {
    const i = (k * n + j) * 2 + side;
    uv.set([(c + side) / 3, (r + v) / 3], i * 2); mat.set([0.55, k, 0, 0], i * 4);
    if (j < n - 1 && side === 0) idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  })));
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), N = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false; mesh.visible = false;
  return {
    mesh, uniforms, W, H,
    /** `down(k)`: how far shutter k has come, 0 to 1. `ribs`: 1 for slats, 0 for one flat sheet. `on(k)`: how lit it is. */
    play({ down, ribs = 1, on = () => 0, grow = 0 }) {
      let any = false;
      cells.forEach(([c, r], k) => {
        const d = down(k), x0 = (c - 1.5) * PITCH.x, top = BASE + (r + 1) * PITCH.y, fall = d * PITCH.y;
        any ||= d > 0;
        rows.forEach(([v, z], j) => {
          const y = Math.min(top, top - fall + v * PITCH.y), hidden = top - fall + v * PITCH.y > top, next = rows[Math.min(j + 1, n - 1)], prev = rows[Math.max(j - 1, 0)];
          const amp = 0.05 * ribs, slope = ((next[1] - prev[1]) * amp) / Math.max(1e-4, (next[0] - prev[0]) * PITCH.y), zz = 0.035 + (hidden ? 0 : z * amp) + (v < 0.03 ? 0.03 * ribs : 0);
          for (const side of [0, 1]) {
            const i = (k * n + j) * 2 + side;
            pos[i * 3] = x0 + side * PITCH.x + (side ? -0.012 : 0.012) * ribs; pos[i * 3 + 1] = y; pos[i * 3 + 2] = d > 0 ? zz : -0.4;
            const l = Math.hypot(1, slope);
            nor[i * 3] = 0; nor[i * 3 + 1] = -slope / l; nor[i * 3 + 2] = 1 / l;
          }
        });
        uniforms.uOn.value[k] = on(k);
      });
      uniforms.uGrow.value = grow;
      mesh.visible = any;
      P.needsUpdate = N.needsUpdate = true;
    },
  };
}
export { clamp, into, mix, out, ramp, smooth, spring };
