/**
 * The film renderer. Every frame is the average of many quick pictures. Each picture is taken from a slightly different
 * place in the pixel, the lens, the open shutter, the sun's disk, the sky, and the light that bounces off sunny
 * surfaces. The average has soft shadows, depth of field, motion blur and bounced colour, with no noise.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export { THREE };

/* ---- sampling ---- */

export function rng(seed = 1) {
  let n = seed;
  return () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
}
const flip = (x) => {
  x = ((x >>> 1) & 0x55555555) | ((x & 0x55555555) << 1);
  x = ((x >>> 2) & 0x33333333) | ((x & 0x33333333) << 2);
  x = ((x >>> 4) & 0x0f0f0f0f) | ((x & 0x0f0f0f0f) << 4);
  x = ((x >>> 8) & 0x00ff00ff) | ((x & 0x00ff00ff) << 8);
  return ((x >>> 16) | (x << 16)) >>> 0;
};
/** Shuffles a number bit by bit from the top, so numbers that shared a block still share one (Owen, by way of Burley). */
const shuffle = (x, seed) => {
  x = (flip(x) + seed) | 0;
  for (const k of [0x6c50b47c, 0xb82f1e52, 0xc7afe638, 0x8d22f6e6]) x ^= Math.imul(x, k);
  return flip(x);
};
const sobol = (n) => { let r = 0; for (let v = 0x80000000; n; n >>>= 1, v = (v ^ (v >>> 1)) >>> 0) if (n & 1) r ^= v; return r >>> 0; };
/**
 * n points spread evenly over the unit square, in the order of time. Every short run of them is spread evenly too, so a
 * thing that moves fast is lit as well as a thing that stands still.
 */
function points(n, seed) {
  const key = (k) => Math.imul(seed * 8 + k, 0x9e3779b1) ^ 0x5bd1e995;
  return Array.from({ length: n }, (_, i) => { const j = shuffle(i, key(0)); return [shuffle(flip(j), key(1)) / 2 ** 32, shuffle(sobol(j), key(2)) / 2 ** 32]; });
}
const disk = ([u, v]) => {
  const r = Math.sqrt(u), a = v * Math.PI * 2;
  return [r * Math.cos(a), r * Math.sin(a)];
};

/* ---- the light every material shares ---- */

export const shared = {
  uEye: { value: new THREE.Vector3() },
  uSunP: { value: new THREE.Vector3() },
  uSunC: { value: new THREE.Color() },
  uSunM: { value: new THREE.Matrix4() },
  uSunT: { value: null },
  uGoboP: { value: new THREE.Vector3() },
  uGoboN: { value: new THREE.Vector3() },
  uGoboU: { value: new THREE.Vector3() },
  uGoboV: { value: new THREE.Vector3() },
  /** cell, thin bar, thick bar, every */
  uGoboA: { value: new THREE.Vector4(1, 0.1, 0.3, 4) },
  /** slide, open from, open to, softness of the bars (1 is a full lattice) */
  uGoboB: { value: new THREE.Vector4(0, -99, 99, 1) },
  uSkyD: { value: [new THREE.Vector3(), new THREE.Vector3()] },
  uSkyC: { value: [new THREE.Color(), new THREE.Color()] },
  uSkyM: { value: [new THREE.Matrix4(), new THREE.Matrix4()] },
  uSkyT0: { value: null },
  uSkyT1: { value: null },
  uVplP: { value: [new THREE.Vector3(), new THREE.Vector3()] },
  uVplN: { value: [new THREE.Vector3(), new THREE.Vector3()] },
  uVplC: { value: [new THREE.Color(), new THREE.Color()] },
  uVplM: { value: [new THREE.Matrix4(), new THREE.Matrix4()] },
  uVplT0: { value: null },
  uVplT1: { value: null },
  uVplR: { value: 0.5 },
  /** how far the bounce lookups wander */
  uVplS: { value: 0.14 },
  uAmb: { value: new THREE.Color(0.1, 0.1, 0.1) },
  uEnvK: { value: 1 },
  uEnvS: { value: new THREE.Vector3(-0.4, 0.45, 0.8) },
  /** The scanner's light: a flat sheet of red. Normal and distance, then strength. */
  uLaser: { value: new THREE.Vector4(1, 0, 0, 0) },
  uLaserK: { value: 0 },
  uSeed: { value: 0 },
  uFrame: { value: 0 },
  uLaserB: { value: [new THREE.Vector3(), new THREE.Vector3()] },
};

const VERT = /* glsl */ `
in vec4 aMat;
in vec3 aCol;
out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vU; out vec4 vM;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  vN = mat3(modelMatrix) * normal;
  vC = aCol; vU = uv; vM = aMat;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/** Every material leaves three pictures: the finished colour, the part of it that is light from the sky and from bounces, and the paint that light fell on. */
export const OUTPUTS = 'layout(location = 0) out vec4 outColor; layout(location = 1) out vec4 outSoft; layout(location = 2) out vec4 outPaint;';
const LIGHT = /* glsl */ `
precision highp float;
precision highp sampler2DShadow;
#define PI 3.14159265359
in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vU; in vec4 vM;
${OUTPUTS}
vec3 gSoft = vec3(0.0), gPaint = vec3(0.0);
uniform vec3 uEye, uSunP, uSunC, uGoboP, uGoboN, uGoboU, uGoboV, uVplP[2], uVplN[2], uVplC[2], uAmb, uEnvS;
uniform vec4 uGoboA, uGoboB, uLaser;
uniform vec3 uLaserB[2];
uniform mat4 uSunM, uVplM[2], uSkyM[2];
uniform vec3 uSkyD[2], uSkyC[2];
uniform sampler2DShadow uSunT, uSkyT0, uSkyT1, uVplT0, uVplT1;
uniform float uVplR, uVplS, uEnvK, uLaserK, uSeed, uFrame;

/** Each pixel starts somewhere else and then walks evenly over the unit square, picture by picture, so it averages out fast. */
vec2 grain(float k) {
  vec2 p = gl_FragCoord.xy + 5.588238 * (uFrame + k * 37.0);
  vec2 a = fract(52.9829189 * fract(vec2(dot(p, vec2(0.06711056, 0.00583715)), dot(p.yx + 47.0, vec2(0.06711056, 0.00583715)))));
  return fract(a + uSeed * vec2(0.7548776662, 0.5698402910) + k * vec2(0.317, 0.713));
}
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
vec3 bump(vec3 n, vec3 p, float k) {
  const float e = 0.35;
  float a = noise3(p), x = noise3(p + vec3(e,0,0)), y = noise3(p + vec3(0,e,0)), z = noise3(p + vec3(0,0,e));
  return normalize(n - k * (vec3(x, y, z) - a) / e);
}

float bars(float x, float cell, float w) {
  float d = abs(fract(x / cell + 0.5) - 0.5) * cell;
  return smoothstep(w * 0.5 - 0.006, w * 0.5 + 0.006, d);
}
/** Sun through a sliding capiz window: thin bars, a thick one every few panes, and panes that differ a little. */
vec3 pane(vec3 p) {
  vec3 d = uSunP - p;
  float t = dot(uGoboP - p, uGoboN) / dot(d, uGoboN);
  vec3 q = p + d * t - uGoboP;
  vec2 a = vec2(dot(q, uGoboU), dot(q, uGoboV));
  return vec3(a, smoothstep(uGoboB.y - 0.5, uGoboB.y + 0.5, a.x) * (1.0 - smoothstep(uGoboB.z - 0.5, uGoboB.z + 0.5, a.x)));
}
float gobo(vec3 p) {
  vec3 g = pane(p);
  vec2 a = g.xy;
  float lit = g.z;
  a += (grain(3.0) - 0.5) * 0.07;
  a.x += uGoboB.x;
  float l = bars(a.x, uGoboA.x, uGoboA.y) * bars(a.y, uGoboA.x, uGoboA.y) * bars(a.x, uGoboA.x * uGoboA.w, uGoboA.z) * bars(a.y, uGoboA.x * uGoboA.w, uGoboA.z);
  l *= 1.0 - 0.09 * hash2(floor(a / uGoboA.x));
  return lit * mix(1.0, l, uGoboB.w);
}

float shade(sampler2DShadow map, mat4 m, vec3 p, float bias) {
  vec4 q = m * vec4(p, 1.0);
  q.xyz /= q.w;
  if (q.w <= 0.0 || any(lessThan(q.xyz, vec3(0.0))) || any(greaterThan(q.xyz, vec3(1.0)))) return 1.0;
  return texture(map, vec3(q.xy, q.z - bias));
}

/** What a shiny surface sees: a white room, a bright window with bars, a darker floor. */
vec3 room(vec3 r, float rough) {
  float up = r.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.34, 0.335, 0.335), vec3(0.93, 0.94, 0.96), smoothstep(0.12, 0.86, up));
  c *= 1.0 - 0.45 * exp(-pow((r.y + 0.06) / (0.10 + rough * 0.3), 2.0));
  vec3 s = normalize(uEnvS), u = normalize(cross(vec3(0, 1, 0), s)), v = cross(s, u);
  float f = dot(r, s);
  vec2 q = vec2(dot(r, u), dot(r, v)) / max(f, 0.05);
  float e = 0.03 + rough * 0.5;
  float w = f > 0.0 ? smoothstep(0.42 + e, 0.42 - e, abs(q.x)) * smoothstep(0.52 + e, 0.52 - e, abs(q.y)) : 0.0;
  float bar = min(smoothstep(0.012, 0.012 + e * 0.6, abs(abs(q.x) - 0.14)), smoothstep(0.012, 0.012 + e * 0.6, abs(abs(q.y) - 0.17)));
  c += w * mix(bar, 0.86, smoothstep(0.05, 0.4, rough)) * vec3(4.6, 4.5, 4.35) / (1.0 + rough * 7.0);
  // a long soft card on the other side, for an edge light
  vec3 k = normalize(vec3(0.95, 0.12, 0.2));
  c += 0.9 * smoothstep(0.90 - rough * 0.25, 0.985, dot(normalize(vec3(r.x, r.y * 0.35, r.z)), k));
  return c * uEnvK;
}

float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (PI * d * d); }
float vis(float nl, float nv, float a) { float k = a * 0.5; return 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)); }
vec3 schlick(vec3 f0, float c) { return f0 + (1.0 - f0) * pow(1.0 - c, 5.0); }

vec3 thrown(int i, sampler2DShadow map, vec3 p, vec3 q, vec3 n, float thin) {
  vec3 w = uVplP[i] - p;
  float dd = dot(w, w);
  w *= inversesqrt(max(dd, 1e-6));
  float c1 = dot(n, w), c2 = -dot(uVplN[i], w);
  if (c2 <= 0.0) return vec3(0.0);
  return uVplC[i] * c2 * (max(c1, 0.0) + thin * max(-c1, 0.0)) / max(dd, uVplR) * shade(map, i == 0 ? uVplM[0] : uVplM[1], q + n * 0.01, 0.0014 / max(dd, 0.05));
}

/** Everything that reaches a surface and leaves toward the eye. m: roughness, coat, metal, translucency. */
vec3 lit(vec3 p, vec3 n, vec3 albedo, vec4 m, float open) {
  vec3 v = normalize(uEye - p);
  float nv = max(dot(n, v), 1e-3), rough = clamp(m.x, 0.05, 1.0), a = rough * rough;
  vec3 f0 = mix(vec3(0.04), albedo, m.z), dif = albedo * (1.0 - m.z);
  vec3 q = p + n * 0.012;

  vec3 toSun = normalize(uSunP - p);
  float nl = dot(n, toSun);
  vec3 sum = vec3(0.0), spec = vec3(0.0);
  float g = gobo(p);
  if (nl > 0.0) {
    float s = g * shade(uSunT, uSunM, q, 0.00045);
    vec3 e = uSunC * nl * s;
    sum += e;
    vec3 h = normalize(toSun + v);
    float nh = max(dot(n, h), 0.0), vh = max(dot(v, h), 0.0);
    spec += e * schlick(f0, vh) * ggx(nh, a) * vis(nl, nv, a) * PI;
    if (m.y > 0.0) spec += e * m.y * schlick(vec3(0.04), vh) * ggx(nh, 0.03) * vis(nl, nv, 0.03) * PI;
  } else if (m.w > 0.0) {
    sum += uSunC * -nl * m.w * g * shade(uSunT, uSunM, p + toSun * 0.05, 0.0004);
  }

  // every pixel looks a little to one side, so each direction of the sky is a soft patch and not a hard point
  vec2 g1 = grain(1.0), g2 = grain(2.0);
  float z = g1.x * 6.2832, y = sqrt(g1.y) * 0.15;
  vec3 tx = normalize(abs(n.y) > 0.9 ? cross(n, vec3(1, 0, 0)) : cross(n, vec3(0, 1, 0))), ty = cross(n, tx);
  vec3 off = (tx * cos(z) + ty * sin(z)) * y;
  float s0 = shade(uSkyT0, uSkyM[0], q + off, 0.0005), s1 = shade(uSkyT1, uSkyM[1], q - off, 0.0005);
  float d0 = dot(n, uSkyD[0]), d1 = dot(n, uSkyD[1]);
  vec3 soft = uSkyC[0] * s0 * (max(d0, 0.0) + m.w * max(-d0, 0.0)) + uSkyC[1] * s1 * (max(d1, 0.0) + m.w * max(-d1, 0.0));

  // light thrown back by two sunny places. The lookup wanders a little, so their shadows have no steps
  z = g2.x * 6.2832; y = sqrt(g2.y) * uVplS;
  off = (tx * cos(z) + ty * sin(z)) * y;
  soft += thrown(0, uVplT0, p, q + off, n, m.w) + thrown(1, uVplT1, p, q - off, n, m.w);

  sum += uAmb * (0.72 + 0.28 * n.y) * open;

  vec3 r = reflect(-v, n);
  float blocked = mix(0.55, 1.0, 0.5 * (s0 + s1));
  vec3 fr = schlick(f0, nv) * mix(1.0, 0.42, rough * (1.0 - m.z));
  spec += room(r, rough) * fr * blocked * open;
  if (m.y > 0.0) spec += room(r, 0.09) * m.y * schlick(vec3(0.04), nv) * blocked * open;

  if (uLaserK > 0.0 && all(greaterThan(p, uLaserB[0])) && all(lessThan(p, uLaserB[1]))) {
    float d = dot(p, uLaser.xyz) - uLaser.w;
    spec += uLaserK * (vec3(5.0, 0.12, 0.12) * exp(-pow(d / 0.013, 2.0)) + vec3(0.55, 0.0, 0.0) * exp(-pow(d / 0.09, 2.0)));
  }
  gPaint = dif; gSoft = dif * soft;
  return dif * (sum + soft) + spec;
}`;
const LEAVE = 'void main() { paint(); outSoft = vec4(gSoft, outColor.a); outPaint = vec4(gPaint, outColor.a); }';

const PLAIN = /* glsl */ `
#ifdef MAP
uniform sampler2D map;
#endif
uniform float uGlow, uGrain, uOpen;
void main() {
  vec3 n = normalize(vN);
  #ifdef BOTH
  if (!gl_FrontFacing) n = -n;
  #endif
  vec3 c = vC;
  #ifdef MAP
  c = texture(map, vU).rgb;
  #endif
  // plaster is never quite flat and never quite one white
  float k = uGrain * step(0.5, vM.x);
  if (k > 0.0) {
    n = bump(n, vP * 7.0, 0.018 * k);
    n = bump(n, vP * 46.0, 0.028 * k);
    c *= 1.0 - 0.022 * k * (noise3(vP * 2.3) - 0.5) - 0.03 * k * (noise3(vP * 90.0) - 0.5);
  }
  outColor = vec4(lit(vP, n, c, vM, uOpen) + c * uGlow, 1.0);
}`;

const GLASS = /* glsl */ `
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(uEye - vP);
  float nv = max(dot(n, v), 0.0), f = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
  vec3 toSun = normalize(uSunP - vP), h = normalize(toSun + v);
  vec3 s = uSunC * gobo(vP) * shade(uSunT, uSunM, vP + n * 0.02, 0.0006) * ggx(max(dot(n, h), 0.0), 0.012) * 0.03;
  float edge = pow(1.0 - nv, 2.4);
  outColor = vec4(room(reflect(-v, n), 0.03) * f * 0.8 + s + vec3(0.62, 0.64, 0.65) * edge * 0.18, clamp(f * 0.8 + edge * 0.24 + 0.02, 0.0, 1.0));
}`;

/** Ink on the wall. Each line rises out of its own baseline, like the headlines on the site. */
const INK = /* glsl */ `
uniform sampler2D map;
uniform vec3 uInk;
uniform float uRise, uFade, uShine;
void main() {
  vec2 u = vec2(vU.x, vU.y - uRise);
  float a = (u.y < 0.0 || u.y > 1.0) ? 0.0 : texture(map, u).a;
  a *= uFade * smoothstep(0.0, 0.01, vU.y) * smoothstep(1.0, 0.99, vU.y);
  if (a < 0.002) discard;
  vec3 n = bump(normalize(vN), vP * 46.0, 0.028);
  outColor = vec4(lit(vP, n, uInk, vec4(0.9, 0.0, 0.0, 0.0), 1.0) + uInk * uShine, a);
}`;

const GLSL = { glslVersion: THREE.GLSL3 };
export function filmMaterial({ map = null, both = false, glow = 0, grain = 1, open = 1, frag = PLAIN, uniforms = {}, defines = {}, ...rest } = {}) {
  return new THREE.ShaderMaterial({
    ...GLSL,
    defines: { ...(map && { MAP: 1 }), ...(both && { BOTH: 1 }), ...defines },
    uniforms: { ...shared, uGlow: { value: glow }, uGrain: { value: grain }, uOpen: { value: open }, ...(map && { map: { value: map } }), ...uniforms },
    vertexShader: VERT,
    fragmentShader: LIGHT + frag.replace('void main()', 'void paint()') + LEAVE,
    side: both ? THREE.DoubleSide : THREE.FrontSide,
    ...rest,
  });
}
export const glassMaterial = () => filmMaterial({ frag: GLASS, both: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
/** `shine`: 0 for ink, about 1 for letters that are switched on. */
export const inkMaterial = (map, color, shine = 0) => filmMaterial({ map, frag: INK, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uInk: { value: new THREE.Color(color) }, uRise: { value: 0 }, uFade: { value: 1 }, uShine: { value: shine } } });

/* ---- turning a studio model into film geometry ---- */

const plain = filmMaterial(), plainBoth = filmMaterial({ both: true }), glass = glassMaterial(), mapped = new Map();
/** Average colour of a canvas texture, for the light it bounces. */
function average(texture) {
  const c = document.createElement('canvas');
  c.width = c.height = 8;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(texture.image, 0, 0, 8, 8);
  const d = g.getImageData(0, 0, 8, 8).data;
  let r = 0, gr = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; gr += d[i + 1]; b += d[i + 2]; }
  return new THREE.Color().setRGB(r / 16320, gr / 16320, b / 16320, THREE.SRGBColorSpace);
}
export function dress(geometry, color, [rough = 0.7, coat = 0, metal = 0, thin = 0] = []) {
  const n = geometry.attributes.position.count, c = new Float32Array(n * 3), m = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { c.set([color.r, color.g, color.b], i * 3); m.set([rough, coat, metal, thin], i * 4); }
  geometry.setAttribute('aCol', new THREE.BufferAttribute(c, 3));
  geometry.setAttribute('aMat', new THREE.BufferAttribute(m, 4));
  if (!geometry.attributes.uv) geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  if (!geometry.index) geometry.setIndex([...Array(n).keys()]);
  for (const name of Object.keys(geometry.attributes)) if (!['position', 'normal', 'uv', 'aCol', 'aMat'].includes(name)) geometry.deleteAttribute(name);
  geometry.morphAttributes = {};
  return geometry;
}

/**
 * Melts everything that never moves on its own into a few meshes, in place. Anything marked `userData.live` keeps its
 * own transform and is melted separately.
 */
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), still = [], lives = [];
  (function walk(node, top) {
    if (!top && node.userData.live) return void lives.push(node);
    if (node.isMesh) still.push(node);
    node.children.forEach((child) => walk(child));
  })(root, true);
  const bins = new Map();
  for (const mesh of still) {
    const src = mesh.material, rel = inv.clone().multiply(mesh.matrixWorld);
    if (src.isShaderMaterial) { mesh.applyMatrix4(mesh.parent.matrixWorld.clone().premultiply(inv)); bins.set(mesh, mesh); continue; }
    const g = mesh.geometry.clone().applyMatrix4(rel);
    const isGlass = src.transmission > 0, both = src.side === THREE.DoubleSide;
    dress(g, src.map ? average(src.map) : src.color, [src.roughness ?? 0.7, src.clearcoat ?? 0, src.metalness ?? 0, src.userData.thin ?? 0]);
    let mat = isGlass ? glass : both ? plainBoth : plain;
    if (src.map) {
      if (!mapped.has(src)) mapped.set(src, filmMaterial({ map: src.map, both, glow: src.userData.glow ?? 0, grain: src.userData.grain ?? 0.4 }));
      mat = mapped.get(src);
    }
    if (!bins.has(mat)) bins.set(mat, []);
    bins.get(mat).push(g);
  }
  for (const live of lives) live.applyMatrix4(live.parent.matrixWorld.clone().premultiply(inv));
  root.clear();
  for (const [mat, list] of bins) {
    if (mat.isMesh) { root.add(mat); continue; }
    const mesh = new THREE.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], mat);
    if (mat === glass) { mesh.layers.set(2); mesh.renderOrder = 5; }
    root.add(mesh);
  }
  for (const live of lives) { root.add(live); bake(live); }
  return root;
}

/* ---- the renderer ---- */

const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const quadGeometry = new THREE.PlaneGeometry(2, 2);
class Pass {
  constructor(fragmentShader, uniforms, extra = {}) {
    this.material = new THREE.ShaderMaterial({ ...GLSL, uniforms, depthTest: false, depthWrite: false, fragmentShader: `precision highp float; in vec2 vUv; layout(location = 0) out vec4 o; ${fragmentShader}`, vertexShader: 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', ...extra });
    this.scene = new THREE.Scene().add(new THREE.Mesh(quadGeometry, this.material));
    this.scene.children[0].frustumCulled = false;
    this.camera = new THREE.Camera();
  }
  run(renderer, target) {
    renderer.setRenderTarget(target);
    renderer.render(this.scene, this.camera);
  }
}

export function createFilm({ width, height, samples = 64, shutter = 0.5, fps = 30, sunMap = 2048, skyMap = 1536, vplMap = 512, near = 0.1, far = 0.4 }) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = false;
  const gl = renderer.getContext();
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_float_blend');

  const depthTarget = (size) => {
    const t = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    t.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
    t.depthTexture.compareFunction = THREE.LessEqualCompare;
    t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter;
    return t;
  };
  const sunT = depthTarget(sunMap), skyT = [depthTarget(skyMap), depthTarget(skyMap)], vplT = [depthTarget(vplMap), depthTarget(vplMap)];
  shared.uSunT.value = sunT.depthTexture;
  shared.uSkyT0.value = skyT[0].depthTexture;
  shared.uSkyT1.value = skyT[1].depthTexture;
  shared.uVplT0.value = vplT[0].depthTexture;
  shared.uVplT1.value = vplT[1].depthTexture;
  const main = new THREE.WebGLRenderTarget(width, height, { count: 3, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const sum = new THREE.WebGLRenderTarget(width, height, { count: 3, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const [guide, calm] = [0, 1].map(() => new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }));
  const final = new THREE.WebGLRenderTarget(width, height, { type: THREE.UnsignedByteType, depthBuffer: false });
  const RSM = 128, rsm = new THREE.WebGLRenderTarget(RSM, RSM, { count: 3, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });

  const depthOnly = new THREE.ShaderMaterial({ ...GLSL, side: THREE.DoubleSide, colorWrite: false, vertexShader: 'void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() {}' });
  const bounce = new THREE.ShaderMaterial({ ...GLSL, side: THREE.DoubleSide, uniforms: { ...shared }, vertexShader: VERT, fragmentShader: LIGHT.replace(OUTPUTS, 'layout(location=0) out vec4 a; layout(location=1) out vec4 b; layout(location=2) out vec4 c;') + 'void main() { a = vec4(vP, 1.0); b = vec4(normalize(gl_FrontFacing ? vN : -vN), 1.0); c = vec4(vC * (1.0 - vM.z * 0.5) * pane(vP).z, 1.0); }' });

  const add = new Pass('layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2; uniform sampler2D t[3]; void main() { ivec2 p = ivec2(gl_FragCoord.xy); o = vec4(min(texelFetch(t[0], p, 0).rgb, vec3(4.0)), 1.0); o1 = vec4(texelFetch(t[1], p, 0).rgb, 1.0); o2 = vec4(texelFetch(t[2], p, 0).rgb, 1.0); }', { t: { value: main.textures } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  // Sky and bounced light are the only things a pixel sees in too few directions, which leaves a fine mesh in the shade.
  // Here that light alone, without the paint, is averaged with neighbours that are about as bright. Print, paint, sun and
  // the edges of things stay as sharp as they were. First: how bright it is at each pixel, and in the small patch around it.
  const BRIGHT = 'uniform sampler2D t[3]; uniform vec2 uSize; float bright(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }', size = { value: new THREE.Vector2(width, height) };
  const gauge = new Pass(/* glsl */ `
    ${BRIGHT}
    void main() {
      ivec2 at = ivec2(gl_FragCoord.xy), last = ivec2(uSize) - 1;
      float l = 0.0, p = 1e-3, l0 = 0.0, p0 = 1e-3, n = 1.0 / texelFetch(t[0], at, 0).a;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
        ivec2 q = clamp(at + ivec2(x, y), ivec2(0), last);
        float a = bright(texelFetch(t[1], q, 0).rgb) * n, b = bright(texelFetch(t[2], q, 0).rgb) * n, w = exp(-float(x * x + y * y) / 3.0);
        l += a * w; p += b * w;
        if (x == 0 && y == 0) { l0 = a; p0 += b; }
      }
      o = vec4(l / p, l0 / p0, 0.0, 1.0);
    }`, { t: { value: sum.textures }, uSize: size });
  const soothe = new Pass(/* glsl */ `
    ${BRIGHT}
    uniform sampler2D uGauge; uniform float uNear, uFar;
    void main() {
      ivec2 at = ivec2(gl_FragCoord.xy), last = ivec2(uSize) - 1;
      vec4 c = texelFetch(t[0], at, 0);
      vec3 l0 = texelFetch(t[1], at, 0).rgb, p0 = texelFetch(t[2], at, 0).rgb, l = vec3(0.0), p = vec3(0.0);
      vec2 e0 = texelFetch(uGauge, at, 0).rg, by = 1.0 / ((e0.r + 0.02) * vec2(uNear, uFar));
      for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) {
        ivec2 q = clamp(at + ivec2(x, y), ivec2(0), last);
        vec2 d = (texelFetch(uGauge, q, 0).rg - e0) * by;
        float w = exp(-dot(d, d) - float(x * x + y * y) / 9.0);
        l += texelFetch(t[1], q, 0).rgb * w; p += texelFetch(t[2], q, 0).rgb * w;
      }
      o = vec4(max(c.rgb + p0 * l / max(p, vec3(1e-6)) - l0, 0.0), c.a);
    }`, { t: { value: sum.textures }, uGauge: { value: guide.texture }, uSize: size, uNear: { value: near }, uFar: { value: far } });
  const finish = new Pass(/* glsl */ `
    uniform sampler2D t; uniform float uExposure, uFrame, uGrain; uniform vec2 uSize; uniform vec3 uTint;
    vec3 neutral(vec3 c) {
      float x = min(c.r, min(c.g, c.b)), off = x < 0.08 ? x - 6.25 * x * x : 0.04;
      c -= off;
      float peak = max(c.r, max(c.g, c.b));
      if (peak < 0.76) return c;
      float d = 0.24, n = 1.0 - d * d / (peak + d - 0.76);
      c *= n / peak;
      return mix(c, vec3(n), 1.0 - 1.0 / (0.15 * (peak - n) + 1.0));
    }
    float h(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    vec3 show(ivec2 p) {
      vec4 s = texelFetch(t, clamp(p, ivec2(0), ivec2(uSize) - 1), 0);
      vec3 c = neutral(max(s.rgb / s.a, 0.0) * uExposure * uTint);
      return mix(12.92 * c, 1.055 * pow(max(c, 1e-6), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    }
    void main() {
      ivec2 at = ivec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
      vec3 c = show(at), sum = c;
      // neighbours that differ by less than the sampling noise are averaged in; real edges are left alone
      float w = 1.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) if (x != 0 || y != 0) {
        vec3 n = show(at + ivec2(x, y)), d = n - c;
        float k = exp(-dot(d, d) / 0.0011) * (x == 0 || y == 0 ? 0.85 : 0.6);
        sum += n * k; w += k;
      }
      c = sum / w;
      vec2 p = gl_FragCoord.xy;
      float g = h(vec3(p, uFrame)) + h(vec3(p + 71.0, uFrame + 17.0)) - 1.0;
      o = vec4(c + g * uGrain / 255.0, 1.0);
    }`, { t: { value: calm.texture }, uExposure: { value: 1 }, uFrame: { value: 0 }, uGrain: { value: 1.7 }, uSize: { value: new THREE.Vector2(width, height) }, uTint: { value: new THREE.Vector3(1, 1, 1) } });

  const S = samples;
  const pix = points(S, 1), lens = points(S, 2).map(disk), sunS = points(S, 3).map(disk), sky = points(S * 2, 4), vplS = [points(S, 5), points(S, 6)];
  const cam = new THREE.PerspectiveCamera(), light = new THREE.PerspectiveCamera(), flat = new THREE.OrthographicCamera(), point = new THREE.PerspectiveCamera(156, 1, 0.04, 60);
  cam.matrixAutoUpdate = light.matrixAutoUpdate = true;
  cam.layers.enable(1);
  cam.layers.enable(2);
  const v = () => new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), F = v(), R = v(), U = v(), tmp = v(), dir = v();
  const readers = [new Float32Array(RSM * RSM * 4), new Float32Array(RSM * RSM * 4), new Float32Array(RSM * RSM * 4)];

  function depthPass(scene, camera, target) {
    renderer.setRenderTarget(target);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);
  }
  const lookFrom = (camera, eye, at) => {
    camera.position.copy(eye);
    camera.up.copy(Math.abs(tmp.subVectors(at, eye).normalize().y) > 0.98 ? new THREE.Vector3(0, 0, -1) : up);
    camera.lookAt(at);
    camera.updateMatrixWorld(true);
  };

  /** Puts one point of the sun's disk, and the window in front of it, where the shot says. */
  function aim({ sun, roi }, [dx, dy]) {
    const far = sun.far ?? 34, size = Math.tan(((sun.size ?? 0.9) * Math.PI) / 180) * far, gob = sun.gobo;
    F.copy(sun.dir).normalize();
    R.crossVectors(up, F).normalize();
    U.crossVectors(F, R);
    const eye = v().copy(sun.at ?? roi.c).addScaledVector(F, far).addScaledVector(R, dx * size).addScaledVector(U, dy * size);
    shared.uSunP.value.copy(eye);
    shared.uSunC.value.copy(sun.color);
    shared.uGoboN.value.copy(F);
    shared.uGoboP.value.copy(gob.at ?? sun.at ?? roi.c).addScaledVector(F, gob.far ?? 11);
    const cr = Math.cos(gob.roll ?? 0.2), sr = Math.sin(gob.roll ?? 0.2);
    shared.uGoboU.value.copy(R).multiplyScalar(cr).addScaledVector(U, sr);
    shared.uGoboV.value.copy(U).multiplyScalar(cr).addScaledVector(R, -sr);
    shared.uGoboA.value.set(gob.cell ?? 1.05, gob.thin ?? 0.1, gob.thick ?? 0.3, gob.every ?? 4);
    shared.uGoboB.value.set(gob.slide ?? 0, gob.from ?? -99, gob.to ?? 99, gob.bars ?? 1);
    return eye;
  }

  /**
   * One finished frame. `stage(time)` puts the scene in its place for that moment and returns
   * { scene, camera: { eye, at, fov, focus, lens, shift, roll }, sun: { dir, far, size, color, gobo... }, sky, roi, exposure }.
   */
  function frame(index, stage) {
    const t0 = index / fps;
    renderer.setRenderTarget(sum);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, false, false);

    // Where the sun lands, once per frame: the places light will bounce from.
    let shot = stage(t0);
    const vpls = [];
    {
      const { scene, sun, roi } = shot;
      const far = roi.r * 2.6;
      aim(shot, [0, 0]);
      flat.left = flat.bottom = -roi.r; flat.right = flat.top = roi.r; flat.near = 0.1; flat.far = far + roi.r * 3;
      flat.updateProjectionMatrix();
      flat.layers.set(0);
      lookFrom(flat, tmp.copy(sun.dir).normalize().multiplyScalar(far).add(roi.c).clone(), roi.c);
      scene.overrideMaterial = bounce;
      renderer.setRenderTarget(rsm);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, false);
      renderer.render(scene, flat);
      scene.overrideMaterial = null;
      for (let k = 0; k < 3; k++) renderer.readRenderTargetPixels(rsm, 0, 0, RSM, RSM, readers[k], undefined, k);
      // more of them near the middle of the region, each a little weaker, and none quite as colourful as the thing it left
      const area = (2 * roi.r) ** 2, [a, b, c] = readers, P = 1.5;
      for (const set of vplS) vpls.push(set.map(([u, w]) => {
        const p = [u, w].map((q) => { const t = q * 2 - 1, m = Math.abs(t); return [0.5 + 0.5 * Math.sign(t) * m ** P, P * m ** (P - 1)]; });
        const i = Math.min(RSM - 1, Math.floor(p[0][0] * RSM)) + RSM * Math.min(RSM - 1, Math.floor(p[1][0] * RSM));
        if (a[i * 4 + 3] < 0.5) return null;
        const k = (area / Math.PI) * (sun.bounce ?? 0.9) * p[0][1] * p[1][1] * 0.5, rgb = [c[i * 4], c[i * 4 + 1], c[i * 4 + 2]], y = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11, sat = sun.stain ?? 0.55;
        return { p: new THREE.Vector3(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]), n: new THREE.Vector3(b[i * 4], b[i * 4 + 1], b[i * 4 + 2]), c: rgb.map((x) => (y + (x - y) * sat) * k) };
      }));
    }

    for (let s = 0; s < S; s++) {
      shared.uSeed.value = s + 1;
      shared.uFrame.value = index % 61;
      const time = t0 + (((s + 0.5) / S - 0.5) * shutter) / fps;
      shot = stage(time);
      const { scene, sun, roi, camera: view } = shot;
      if (shot.fill) shared.uAmb.value.copy(shot.fill);
      shared.uEnvS.value.copy(sun.dir);
      shared.uEnvK.value = shot.env ?? 1;
      scene.updateMatrixWorld(true);

      const eye = aim(shot, sunS[s]), dist = eye.distanceTo(roi.c);
      light.fov = ((2 * Math.asin(Math.min(0.99, roi.r / dist))) * 180) / Math.PI;
      light.aspect = 1; light.near = Math.max(0.5, dist - roi.r * 1.6); light.far = dist + roi.r * 1.9;
      light.updateProjectionMatrix();
      light.layers.set(0);
      lookFrom(light, eye, roi.c);
      shared.uSunM.value.multiplyMatrices(BIAS, light.projectionMatrix).multiply(light.matrixWorldInverse);

      scene.overrideMaterial = depthOnly;
      depthPass(scene, light, sunT);

      // sky: two directions of the half sphere in front of the wall, brighter from above. More of them straight ahead, each a little weaker
      for (let k = 0; k < 2; k++) {
        const [a, b] = sky[s * 2 + k], z = (Math.sqrt(1 + 8 * a) - 1) / 2, q = Math.sqrt(1 - z * z), ph = b * Math.PI * 2;
        dir.set(q * Math.cos(ph), q * Math.sin(ph), z);
        if (shot.skyTurn) dir.applyQuaternion(shot.skyTurn);
        flat.left = flat.bottom = -roi.r; flat.right = flat.top = roi.r; flat.near = 0.1; flat.far = roi.r * 5;
        flat.updateProjectionMatrix();
        lookFrom(flat, tmp.copy(dir).multiplyScalar(roi.r * 2.4).add(roi.c).clone(), roi.c);
        shared.uSkyD.value[k].copy(dir);
        const lift = dir.y * 0.5 + 0.5;
        shared.uSkyC.value[k].copy(shot.sky.low).lerp(shot.sky.high, lift * lift * (3 - 2 * lift)).multiplyScalar(1 / (0.5 + z));
        shared.uSkyM.value[k].multiplyMatrices(BIAS, flat.projectionMatrix).multiply(flat.matrixWorldInverse);
        depthPass(scene, flat, skyT[k]);
      }

      // two places that throw light back
      shared.uVplR.value = shot.near ?? 1.1;
      for (let k = 0; k < 2; k++) {
        const extra = k && shot.glow ? shot.glow(vplS[k][s]) : null, spot = extra ?? vpls[k][s];
        if (!spot) { shared.uVplC.value[k].setRGB(0, 0, 0); continue; }
        point.layers.set(0);
        lookFrom(point, tmp.copy(spot.p).addScaledVector(spot.n, 0.03).clone(), v().copy(spot.p).add(spot.n));
        shared.uVplP.value[k].copy(spot.p);
        shared.uVplN.value[k].copy(spot.n);
        if (extra) shared.uVplC.value[k].setRGB(...extra.c);
        else shared.uVplC.value[k].setRGB(spot.c[0] * sun.color.r, spot.c[1] * sun.color.g, spot.c[2] * sun.color.b);
        shared.uVplM.value[k].multiplyMatrices(BIAS, point.projectionMatrix).multiply(point.matrixWorldInverse);
        depthPass(scene, point, vplT[k]);
      }
      scene.overrideMaterial = null;

      // camera: a point on the lens, with the plane in focus held still
      const at = view.at, eyeC = view.eye, f = view.focus ?? eyeC.distanceTo(at);
      F.subVectors(at, eyeC).normalize();
      R.crossVectors(F, up).normalize();
      U.crossVectors(R, F);
      if (view.roll) { const c = Math.cos(view.roll), q = Math.sin(view.roll), r0 = R.clone(); R.multiplyScalar(c).addScaledVector(U, q); U.multiplyScalar(c).addScaledVector(r0, -q); }
      const lx = lens[s][0] * (view.lens ?? 0), ly = lens[s][1] * (view.lens ?? 0);
      cam.position.copy(eyeC).addScaledVector(R, lx).addScaledVector(U, ly);
      cam.matrixWorld.makeBasis(R, U, F.clone().negate()).setPosition(cam.position);
      cam.matrixAutoUpdate = false;
      cam.matrixWorldAutoUpdate = false;
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      const near = view.near ?? 0.12, hh = Math.tan((view.fov * Math.PI) / 360) * near, hw = (hh * width) / height;
      const [jx, jy] = [pix[s][0], pix[s][1]].map((u) => { const w = 1.5 * (u < 0.5 ? Math.sqrt(2 * u) - 1 : 1 - Math.sqrt(2 - 2 * u)); return w; });
      const sx = (view.shift?.[0] ?? 0) * 2 * hw + (jx * 2 * hw) / width - (lx * near) / f, sy = (view.shift?.[1] ?? 0) * 2 * hh + (jy * 2 * hh) / height - (ly * near) / f;
      cam.projectionMatrix.makePerspective(-hw + sx, hw + sx, hh + sy, -hh + sy, near, 90);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      shared.uEye.value.copy(cam.position);
      renderer.setRenderTarget(main);
      renderer.setClearColor(shot.back ?? 0xffffff, 1);
      renderer.clear(true, true, false);
      renderer.render(scene, cam);
      add.run(renderer, sum);
    }

    const u = finish.material.uniforms;
    u.uExposure.value = shot.exposure ?? 1;
    u.uFrame.value = index % 997;
    if (shot.tint) u.uTint.value.set(...shot.tint);
    gauge.run(renderer, guide);
    soothe.run(renderer, calm);
    finish.run(renderer, final);
    renderer.setRenderTarget(null);
    renderer.clear();
    return shot;
  }

  const bytes = new Uint8Array(width * height * 4);
  return {
    renderer, frame, width, height, fps,
    /** The last frame as rows of RGBA, top row first. */
    pixels() {
      renderer.readRenderTargetPixels(final, 0, 0, width, height, bytes);
      return bytes;
    },
  };
}
