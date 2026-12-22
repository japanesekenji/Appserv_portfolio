/** One strip of receipt paper, white in front and red behind. It bends and twists the way paper can, and never stretches. */
import fontMono from '../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2?url';
import { inkStar, print, RED } from '../src/kit.js';
import { filmMaterial, THREE } from './engine.js';
import { LANE } from './set.js';

document.fonts.add(await new FontFace('GeistMono', `url(${fontMono})`, { weight: '100 900' }).load());

const INK = '#26262a', SOFT = '#6f6f76';
export const WIDTH = LANE.w;
/** Where each entry sits on the paper, measured from its leading edge. */
export const ENTRY = { receipt: [0, 2.02], stock: [2.06, 2.76], ledger: [2.8, 3.78], bir: [3.82, 4.5] };

/* ---- what is printed ---- */

const money = (n) => n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Writes rows top to bottom. A row is [left, right, middle] with a size and a weight. */
function writer(g, y) {
  const w = WIDTH, m = 0.075;
  const api = {
    y,
    row(cells, { size = 0.062, weight = 440, gap = 0.092, color = INK } = {}) {
      g.fillStyle = color;
      g.font = `${weight} ${size}px GeistMono`;
      g.letterSpacing = `${-size * 0.012}px`;
      const [l, r, c] = cells;
      if (l) { g.textAlign = 'left'; g.fillText(l, m, api.y); }
      if (r) { g.textAlign = 'right'; g.fillText(r, w - m, api.y); }
      if (c) { g.textAlign = 'center'; g.fillText(c, w / 2, api.y); }
      api.y += gap;
      return api;
    },
    /** Three columns: text, debit, credit. */
    cols(a, b, c, { weight = 440, gap = 0.092, size = 0.062 } = {}) {
      g.fillStyle = INK; g.font = `${weight} ${size}px GeistMono`; g.letterSpacing = `${-size * 0.012}px`;
      g.textAlign = 'left'; g.fillText(a, m, api.y); g.textAlign = 'right';
      if (b) g.fillText(b, w * 0.695, api.y);
      if (c) g.fillText(c, w - m, api.y);
      api.y += gap;
      return api;
    },
    cut(gap = 0.092) {
      g.strokeStyle = 'rgba(38,38,42,.45)'; g.lineWidth = 0.005; g.setLineDash([0.022, 0.016]);
      g.beginPath(); g.moveTo(m, api.y - 0.045); g.lineTo(w - m, api.y - 0.045); g.stroke(); g.setLineDash([]);
      api.y += gap - 0.03;
      return api;
    },
    rule(x0, x1, dy = -0.07, twice) {
      g.fillStyle = INK; g.fillRect(x0, api.y + dy, x1 - x0, 0.006);
      if (twice) g.fillRect(x0, api.y + dy + 0.014, x1 - x0, 0.006);
      return api;
    },
    skip(n) { api.y += n; return api; },
  };
  return api;
}
const paper = (g, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, WIDTH, h); };

function firstSale() {
  const H = 4.6;
  return [print(WIDTH, H, (g) => {
    paper(g, H);
    inkStar(g, WIDTH / 2, 0.19, 0.15, INK);
    writer(g, 0.385)
      .row([, , 'BITUIN TRADING'], { size: 0.078, weight: 660, gap: 0.1 })
      .row([, , 'Divisoria store, Manila']).row([, , 'VAT REG TIN 000-000-000-00000'], { size: 0.054, gap: 0.115 })
      .row([, , 'SALES INVOICE'], { weight: 640, gap: 0.115 })
      .row(['No. 006418', '10:45 AM']).cut()
      .row(['1 Sardines, 155 g', '28.00']).cut()
      .row(['TOTAL DUE', '28.00'], { size: 0.078, weight: 680, gap: 0.105 })
      .row(['Cash', '50.00']).row(['Change', '22.00']).cut()
      .row(['VATable Sales', '25.00']).row(['VAT Amount', '3.00']).row(['VAT-Exempt Sales', '0.00'])
      .skip(0.03).row([, , 'Salamat po!']);
    const head = (y, a, b) => writer(g, y).rule(0.075, WIDTH - 0.075, -0.09).row([a, b], { weight: 660, size: 0.066, gap: 0.105 });
    head(ENTRY.stock[0] + 0.15, 'STOCK', 'Divisoria').row(['Sardines, 155 g']).row(['On hand', '720'], {}).row(['Sold', '\u22121']).skip(0.004).row(['Left', '719'], { weight: 680, size: 0.078 });
    head(ENTRY.ledger[0] + 0.15, 'LEDGER').skip(-0.105).cols('', 'Debit', 'Credit', { gap: 0.11 })
      .cols('Cash', '28.00').cols('Sales', '', '25.00').cols('Output VAT', '', '3.00').skip(0.028).rule(0.44, 0.765, -0.082).rule(0.8, WIDTH - 0.075, -0.082)
      .cols('', '28.00', '28.00', { weight: 680, gap: 0.05 }).rule(0.44, 0.765, -0.02, true).rule(0.8, WIDTH - 0.075, -0.02, true);
    head(ENTRY.bir[0] + 0.15, 'BIR 2550Q', 'Q4 2026').row(['31A Sales', '+25.00']).row(['31B Output tax', '+3.00'], { weight: 680 });
  }, 950), H];
}

/** What follows: the next sales of the day and everything they touch. Repeats along the paper. */
function restOfDay() {
  let H = 1;
  const sale = (w, no, time, lines) => {
    const total = lines.reduce((s, l) => s + l[1], 0);
    w.rule(0.075, WIDTH - 0.075, -0.09).row(['SALES INVOICE', time], { weight: 660 }).row([`No. ${no}`]);
    for (const [name, price] of lines) w.row([name, money(price)]);
    return w.row(['TOTAL DUE', money(total)], { weight: 680, size: 0.074, gap: 0.12 });
  };
  const note = (w, title, right, rows) => {
    w.rule(0.075, WIDTH - 0.075, -0.09).row([title, right], { weight: 660, gap: 0.1 });
    for (const r of rows) w.row(r);
    return w.skip(0.03);
  };
  const day = (g) => {
    paper(g, H);
    const w = writer(g, 0.098); // the seam between two repeats falls in the white above a rule
    note(w, 'STOCK', 'Main', [['Rice, 25 kg', '84'], ['Issued', '\u22124'], ['Left', '80']]);
    sale(w, '006419', '10:48 AM', [['2 Cooking oil, 1 L', 224], ['1 Laundry soap', 33.6]]);
    note(w, 'PAYROLL', 'Cutoff', [['M. Reyes', 'Present'], ['J. Santos', 'Present'], ['SSS, PhilHealth', 'Done']]);
    note(w, 'WORK ORDER', '00087', [['Repack rice, 5 kg', '40'], ['Made', '40']]);
    sale(w, '006420', '10:51 AM', [['1 Eggs, tray of 30', 255], ['3 Sardines, 155 g', 84]]);
    note(w, 'PURCHASE', '00231', [['Ordered', '144'], ['Received', '144'], ['Billed', '144']]);
    note(w, 'ASSET', '00014', [['Delivery truck', 'In use'], ['Next service', '12 Jan']]);
    sale(w, '006421', '10:54 AM', [['1 Instant coffee', 224], ['2 Soy sauce, 1 L', 112]]);
    note(w, 'PROJECT', '00009', [['Cebu branch', '62%'], ['Hours this week', '38']]);
    note(w, 'QUOTATION', '00118', [['Aling Nena Store', 'Won'], ['To invoice', '4,480.00']]);
    return w.y - 0.098;
  };
  H = day(document.createElement('canvas').getContext('2d')); // a dry run, to learn how long it is
  return [print(WIDTH, H, day, 620), H];
}

/* ---- the path: a turtle that only bends about the paper's width and twists about its length ---- */

export class Path {
  /** steps: [{ len, bend, twist }] in radians. Bends and twists build up and die down softly inside each step. */
  constructor(start, steps, ds = 0.02) {
    const T = start.t.clone().normalize(), W = start.w.clone().normalize(), N = new THREE.Vector3().crossVectors(W, T), P = start.p.clone();
    const rows = [], q = new THREE.Quaternion();
    let s = 0;
    const push = () => rows.push(P.x, P.y, P.z, W.x, W.y, W.z, N.x, N.y, N.z);
    push();
    for (const { len, bend = 0, twist = 0, plain } of steps) {
      const n = Math.max(1, Math.round(len / ds)), h = len / n;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) / n, k = plain ? 1 / n : ((x < 0.18 ? x / 0.18 : x > 0.82 ? (1 - x) / 0.18 : 1) / 0.82) / n;
        if (bend) { q.setFromAxisAngle(W, bend * k); T.applyQuaternion(q); N.applyQuaternion(q); }
        if (twist) { const kk = (6 * x * (1 - x)) / n; q.setFromAxisAngle(T, twist * kk); W.applyQuaternion(q); N.applyQuaternion(q); }
        P.addScaledVector(T, h);
        s += h;
        push();
      }
    }
    this.rows = new Float32Array(rows);
    this.count = rows.length / 9;
    this.length = s;
    this.step = s / (this.count - 1);
    this.end = { p: P.clone(), t: T.clone(), w: W.clone() };
  }
  /** Writes point, width direction and normal at distance s into the array. */
  at(s, o) {
    const x = Math.min(Math.max(s / this.step, 0), this.count - 1.001), i = Math.floor(x), f = x - i, a = i * 9, r = this.rows;
    for (let k = 0; k < 9; k++) o[k] = r[a + k] + (r[a + 9 + k] - r[a + k]) * f;
    return o;
  }
}

/* ---- the paper ---- */

const PAPER = /* glsl */ `
uniform sampler2D map, uMore;
uniform float uFirst, uPeriod, uInkOn;
uniform vec4 uBand[3];
void main() {
  float u = vU.y, x = vU.x;
  // the torn edge of a receipt
  if (u < 0.035 * abs(fract(x * 15.0) * 2.0 - 1.0)) discard;
  vec3 n = normalize(vN);
  bool front = gl_FrontFacing;
  if (!front) n = -n;
  n = bump(n, vec3(x * 1.1, u, 0.0) * 60.0, 0.03);
  vec3 c;
  if (front) {
    vec2 uv = u < uFirst ? vec2(x, 1.0 - u / uFirst) : vec2(x, 1.0 - fract((u - uFirst) / uPeriod));
    vec2 gx = vec2(dFdx(x), -dFdx(u)), gy = vec2(dFdy(x), -dFdy(u));
    vec3 t = u < uFirst ? textureGrad(map, uv, gx / vec2(1.0, uFirst), gy / vec2(1.0, uFirst)).rgb : textureGrad(uMore, uv, gx / vec2(1.0, uPeriod), gy / vec2(1.0, uPeriod)).rgb;
    // entries a room adds are printed row by row
    for (int i = 0; i < 3; i++) if (u > uBand[i].x && u < uBand[i].y) {
      float r = (u - uBand[i].x) / (uBand[i].y - uBand[i].x) * uBand[i].w, row = floor(r);
      if (x > clamp(uBand[i].z * (uBand[i].w + 0.6) - row, 0.0, 1.0)) t = vec3(1.0);
    }
    c = mix(vec3(0.905, 0.9, 0.885), vec3(0.016), (1.0 - t.r) * uInkOn);
  } else c = vec3(0.765, 0.0065, 0.0105);
  c *= 1.0 - 0.03 * (noise3(vec3(x * 1.1, u, 1.0) * 40.0) - 0.5);
  outColor = vec4(lit(vP, n, c, vec4(0.9, 0.0, 0.0, 0.2), 1.0), 1.0);
}`;

export function createStrip({ longest = 52 } = {}) {
  // fine rows where the print is read up close, longer ones after that
  const us = [];
  for (let u = 0; u < 6; u += 0.03) us.push(u);
  for (let u = 6; u < longest; u += 0.055) us.push(u);
  const COL = 5, n = us.length, pos = new Float32Array(n * COL * 3), nor = new Float32Array(n * COL * 3), uv = new Float32Array(n * COL * 2), col = new Float32Array(n * COL * 3).fill(0.9), mat = new Float32Array(n * COL * 4), idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < COL; j++) {
    const k = i * COL + j;
    uv[k * 2] = j / (COL - 1); uv[k * 2 + 1] = us[i];
    mat.set([0.9, 0, 0, 0.2], k * 4);
    if (i < n - 1 && j < COL - 1) idx.push(k, k + COL, k + 1, k + 1, k + COL, k + COL + 1);
  }
  const g = new THREE.BufferGeometry();
  const P = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), N = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', P); g.setAttribute('normal', N);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4));
  g.setIndex(idx);
  const [first, uFirst] = firstSale(), [more, uPeriod] = restOfDay();
  more.wrapT = THREE.RepeatWrapping;
  first.anisotropy = more.anisotropy = 16;
  const bands = [ENTRY.stock, ENTRY.ledger, ENTRY.bir].map(([a, b], i) => new THREE.Vector4(a, b, 0, [7, 9, 6][i]));
  const material = filmMaterial({ map: first, both: true, frag: PAPER, uniforms: { uMore: { value: more }, uFirst: { value: uFirst }, uPeriod: { value: uPeriod }, uBand: { value: bands }, uInkOn: { value: 1 } } });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  const a = new Float32Array(9), b = new Float32Array(9), half = WIDTH / 2;
  return {
    mesh,
    /** Prints an entry: 0 stock, 1 ledger, 2 BIR. */
    ink: (i, k) => { bands[i].z = k; },
    /**
     * Lays the paper along the path with its leading edge at distance `head`. `tail` is where the paper starts.
     * `sway(s, u)` moves it along its normal, `curl` rolls the leading edge forward.
     */
    lay(path, head, { sway = () => 0, curl = 0.2, tail = 0 } = {}) {
      let last = 0;
      for (let i = 0; i < n; i++) {
        const u = us[i], s = Math.max(tail, head - u);
        path.at(s, a);
        const lead = Math.exp(-u / 0.55), d = sway(s, u) + curl * lead * lead;
        path.at(s + 0.01, b);
        // tilt of the normal from the sway, by difference
        const d2 = sway(s + 0.01, u - 0.01) + curl * Math.exp(-(2 * (u - 0.01)) / 0.55), slope = (d2 - d) / 0.01;
        for (let j = 0; j < COL; j++) {
          const w = (j / (COL - 1) - 0.5) * 2, k = (i * COL + j) * 3, bow = -0.018 * w * w;
          for (let c = 0; c < 3; c++) {
            const t = (b[c] - a[c]) / 0.01;
            pos[k + c] = a[c] + a[3 + c] * w * half + a[6 + c] * (d + bow);
            nor[k + c] = a[6 + c] - t * slope + a[3 + c] * 0.06 * w;
          }
        }
        if (s > tail) last = i;
      }
      g.setDrawRange(0, Math.max(0, Math.min(last + 1, n - 1)) * (COL - 1) * 6);
      P.needsUpdate = N.needsUpdate = true;
    },
  };
}
