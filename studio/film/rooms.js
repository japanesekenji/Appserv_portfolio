/** The nine rooms, one for each app. Every room returns its model and a function that moves it: play(t, k), where k is the
 *  number of seconds since the paper reached the room. Origins are the middle of the floor at the front edge. */
import { facetStar, inkStar, starShape } from '../src/kit.js';
import { carton, garapon } from '../src/scenes.js';
import { THREE } from './engine.js';
import { BEAT, clamp, drop, go, into, mix, out, ramp, spring } from './ease.js';
import { INK, inkPlane, live, lyingTin, rounded, sachet, sheet, text, tin, V } from './parts.js';
import { at, box, C, cyl, extrude, group, lathe, LANE, mesh, RED, ROOM, room, soft } from './set.js';

/* ---- 1. point of sale ---- */

export function counter() {
  const hero = live(tin());
  // the printer: a side profile pulled across the paper's width
  const body = extrude(rounded([[-0.72, 0], [-0.72, 0.74], [-0.5, 0.92], [0.2, 0.92], [0.74, 0.44], [0.74, 0]], 0.09), 1.62, 0.035, 5).rotateY(-Math.PI / 2);
  const front = Math.atan2(0.48, 0.54);
  const printer = group(
    mesh(body, C.white),
    mesh(box(1.3, 0.012, 0.13, 0.004, 2), C.slot, [0, 0.921, 0]),
    mesh(box(1.34, 0.05, 0.05, 0.012, 3), C.chrome, [0, 0.935, 0.09]),
    mesh(box(1.63, 0.012, 1.3, 0.003, 2), C.grey, [0, 0.3, 0.0]),
    mesh(extrude(starShape(0.2), 0.016, 0.004, 2), C.ink, [-0.56, 0.7, 0.485], [front - Math.PI / 2, 0, 0]),
    mesh(cyl(0.05, 0.03, 40), C.red, [0.56, 0.7, 0.485], [front, 0, 0]),
    // the scanner's window
    mesh(box(0.02, 0.42, 0.6, 0.008, 3), C.ink, [-0.812, 0.5, -0.1]),
  );
  // sweets in a jar, all white, so that the can stays the only red thing
  const jar = garapon();
  const sweet = new THREE.SphereGeometry(0.112, 24, 16);
  jar.traverse((o) => { if (!o.isMesh) return; if (o.material.color?.getHexString() === new THREE.Color(RED).getHexString()) o.material = C.white; if (o.geometry.type === 'SphereGeometry') o.geometry = sweet; });
  jar.scale.setScalar(0.78);
  // strips of sachets, hung from the ceiling the way every tindahan does it
  const chains = [-1.74, -1.4, -1.06, -0.72, -0.38, -0.04].map((x, i) => {
    const kind = [0, 2, 1, 0, 2, 1][i], g = live(...Array.from({ length: [3, 4, 3, 4, 3, 4][i] }, (_, k) => { const m = sachet(kind); m.scale.setScalar(0.226); m.position.set(0, -0.2 - k * 0.362, 0); return m; }));
    return at(g, x, ROOM.h, -2.42);
  });
  const coin = lathe(soft([[0, 0], [0.13, 0, 0.012], [0.13, 0.03, 0.012], [0.112, 0.03, 0.004], [0.108, 0.024, 0.004], [0, 0.024]], 0.008, 3), 48);
  const coins = [[-0.98, -0.42, 1.12, 0], [-0.62, -0.22, 1.12, 1], [-1.26, -0.18, 0.86, 2], [0.2, -0.36, 0.86, 3]].map(([x, z, k, r]) => { const c = live(mesh(coin, C.chrome)); c.scale.setScalar(k); c.userData.at = [x, z, r]; return c; });
  const g = group(room(), hero, at(printer, LANE.x, 0, LANE.z), at(jar, -1.36, 0, -1.72, 0.4), chains, coins);
  return {
    g, hero,
    play(t, k, { land = 0, coins: falls = [] } = {}) {
      const hit = t - land;
      // the change, 22.00: two tens and two ones, dropped on the counter
      coins.forEach((c, i) => {
        const [x, z, r] = c.userData.at, q = t - (falls[i] ?? 0), w = q > 0 ? 0.5 * Math.exp(-q * 5.5) : 0.7;
        c.visible = q > -0.4;
        c.position.set(x, drop(t, falls[i] ?? 0, 1.9, { g: 24, bounce: 0.3, times: 3 }) + 0.13 * w * 0.7, z);
        c.rotation.set(w * Math.sin(q * 30 + i), r + q * 2 * Math.exp(-Math.max(0, q) * 3), w * Math.cos(q * 30 + i));
      });
      chains.forEach((c, i) => { c.rotation.z = 0.012 * Math.sin(t * 1.3 + i * 1.7) + (hit > 0 ? 0.035 * Math.exp(-hit * 1.6) * Math.sin(hit * 9 + i * 0.8) : 0); c.rotation.x = 0.01 * Math.sin(t * 1.7 + i); });
    },
  };
}

/* ---- 2. stock: a rack that feeds itself ---- */

export function shelf() {
  const R = 0.24, L = 0.62, z = -1.05, canMesh = lyingTin(R, L);
  // the path of a can's middle: along a rail, around the end, back along the next one
  const x0 = -1.5, x1 = -0.12, tilt = 0.085, rows = [2.52, 1.74, 0.96], pts = [];
  rows.forEach((y, i) => {
    const right = i % 2 === 0, a = right ? x0 : x1, b = right ? x1 : x0;
    for (let n = 0; n <= 20; n++) { const f = n / 20; pts.push(V(mix(a, b, f), y - f * (x1 - x0) * tilt, z)); }
    if (i < 2) {
      const from = pts.at(-1), to = rows[i + 1], r = (from.y - to) / 2, cx = from.x, cy = from.y - r, side = right ? 1 : -1;
      for (let n = 1; n < 14; n++) { const an = Math.PI / 2 - (n / 14) * Math.PI; pts.push(V(cx + side * Math.cos(an) * r * 0.62, cy + Math.sin(an) * r, z)); }
    }
  });
  const end = pts.at(-1);
  pts.push(V(end.x + 0.17, end.y - 0.03, z), V(end.x + 0.27, end.y - 0.14, z), V(end.x + 0.29, end.y - 0.4, z), V(end.x + 0.29, R + 0.05, z));
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const stop = acc[pts.length - 5]; // where the first can waits
  const where = (s) => {
    let i = 1;
    while (i < acc.length - 1 && acc[i] < s) i++;
    return pts[i - 1].clone().lerp(pts[i], clamp((s - acc[i - 1]) / (acc[i] - acc[i - 1])));
  };
  const step = R * 2 + 0.012, cans = Array.from({ length: Math.floor(stop / step) + 1 }, () => live(canMesh.clone()));
  const rail = (y, right) => {
    const len = x1 - x0 + 0.3, g = group(mesh(box(len, 0.045, L + 0.1, 0.015, 3), C.white), mesh(box(len, 0.09, 0.03, 0.012, 3), C.white, [0, 0.04, L / 2 + 0.05]), mesh(box(len, 0.09, 0.03, 0.012, 3), C.white, [0, 0.04, -L / 2 - 0.05]));
    g.position.set((x0 + x1) / 2 + (right ? -0.14 : 0.14), y - ((x1 - x0) * tilt) / 2 - R - 0.03, z);
    g.rotation.z = right ? -Math.atan(tilt) : Math.atan(tilt);
    return g;
  };
  const guide = (cx, cy, r, side) => {
    const s = new THREE.Shape(), n = 26, q = r * 0.62 + R + 0.03, p = r + R + 0.03;
    for (let i = 0; i <= n; i++) { const a = Math.PI / 2 - (i / n) * Math.PI; s[i ? 'lineTo' : 'moveTo'](cx + side * Math.cos(a) * q, cy + Math.sin(a) * p); }
    for (let i = n; i >= 0; i--) { const a = Math.PI / 2 - (i / n) * Math.PI; s.lineTo(cx + side * Math.cos(a) * (q + 0.04), cy + Math.sin(a) * (p + 0.04)); }
    return mesh(extrude(s, L + 0.12, 0.008, 2), C.white, [0, 0, z]);
  };
  const y0 = rows[0] - (x1 - x0) * tilt, y1 = rows[1] - (x1 - x0) * tilt;
  const posts = [[-1.9, 1], [-1.9, -1], [0.27, -1]].map(([x, s]) => mesh(box(0.07, 2.74, 0.07, 0.02, 3), C.white, [x, 1.37, z + s * (L / 2 + 0.115)]));
  const gate = live(mesh(box(0.035, 0.2, L, 0.012, 3), C.chrome));
  gate.position.set(end.x + R + 0.03, end.y - R + 0.1, z);
  // cartons at the back, so the room is a stockroom
  const back = group(at(carton(0.95, 0.66, 0.6, C.card), 0.02, 0, 0), at(carton(0.8, 0.5, 0.56, C.card), -0.03, 0.665, 0, 0.12), at(carton(0.62, 0.42, 0.5, C.card, { tag: false }), 0.05, 1.17, 0, -0.2));
  // the sold can drops into an open carton
  const bw = 0.6, bh = 0.5, bd = 0.82, wall = (w, h, d, x, y, zz) => mesh(box(w, h, d, 0.01, 2), C.card, [x, y, zz]);
  const crate = live(wall(bw, bh, 0.03, 0, bh / 2, bd / 2), wall(bw, bh, 0.03, 0, bh / 2, -bd / 2), wall(0.03, bh, bd, bw / 2, bh / 2, 0), wall(0.03, bh, bd, -bw / 2, bh / 2, 0), wall(bw, 0.03, bd, 0, 0.015, 0), mesh(extrude(starShape(0.3), 0.012, 0.004, 2), C.ink, [0, 0.26, bd / 2 + 0.017]));
  crate.position.set(end.x + 0.29, 0, z);
  const g = group(room(), rail(rows[0], true), rail(rows[1], false), rail(rows[2], true), guide(x1, (y0 + rows[1]) / 2, (y0 - rows[1]) / 2, 1), guide(x0, (y1 + rows[2]) / 2, (y1 - rows[2]) / 2, -1), posts,
    crate, gate, cans, at(back, 1.46, 0, -2.26, -0.06));
  return {
    g,
    /** `k` is the time since the rack was told that a can was sold. */
    play(t, k) {
      const thud = k - 0.44;
      crate.position.y = thud > 0 ? 0.035 * Math.exp(-thud * 9) * Math.abs(Math.sin(thud * 15)) : 0;
      gate.position.y = end.y - R + 0.1 - 0.24 * go(k, -0.06, 0.05) + 0.24 * go(k, 0.24, 0.36);
      cans.forEach((c, i) => {
        const base = stop - i * step;
        let s = base;
        if (i === 0) s = k <= 0 ? base : Math.min(base + 0.5 * 9.5 * k * k, acc.at(-1)); // the first one rolls off and drops
        else {
          const kk = k - 0.1 - i * 0.042, go1 = clamp(kk / 0.34);
          s = base + step * (kk <= 0 ? 0 : go1 < 1 ? into(go1, 1.7) : 1 - 0.05 * Math.exp(-(kk - 0.34) * 9) * Math.abs(Math.sin((kk - 0.34) * 17)));
        }
        const p = where(Math.max(0, s));
        if (s < 0) p.x += s;
        c.position.copy(p);
        // it turns by the distance it rolls, the other way on the way back
        const lane = acc.findIndex((a) => a > s), dir = lane < 22 ? -1 : lane < 56 ? 1 : -1;
        c.rotation.z = (dir * (s - base) + base * 1.7) / R;
      });
    },
  };
}

/* ---- 3. accounting: the scale and the tax form ---- */

const weight = (n, w, h, material, color) => {
  const face = sheet(w - 0.1, h - 0.08, (c) => { c.fillStyle = material === C.red ? RED : '#f4f3f1'; c.fillRect(0, 0, 9, 9); text(c, n, (w - 0.1) / 2, (h - 0.08) / 2 + 0.072, 0.205, { weight: 760, color, track: -0.03 }); }, 700, { roughness: material === C.red ? 0.42 : 0.5, clearcoat: 0.4 });
  return live(at(group(mesh(box(w, h, 0.5, 0.045, 5), material), at(face, 0, 0, 0.2515)), 0, h / 2, 0));
};

/** BIR Form 2550Q, items 31 to 34, with the same labels and figures as the website. Only the digits that change can move. */
function taxForm() {
  const w = 2.36, h = 2.66, L = 0.08, R = w - 0.08, colA = [0.95, 0.7], colB = [1.76, R - 1.76], top = 1.42, rowH = 0.285, num = 0.088, adv = num * 0.6;
  const rows = [['31', ['VATable Sales'], '1,842,600.00', '221,112.00'], ['32', ['Zero-Rated Sales'], '0.00'], ['33', ['Exempt Sales'], '684,250.00'], ['34', ['Total Sales &', 'Output Tax Due'], '2,526,850.00', '221,112.00']];
  const right = { a: colA[0] + colA[1] - 0.03, b: colB[0] + colB[1] };
  const line = (i) => top + i * rowH + rowH / 2 + num * 0.35;
  /** Writes a figure right-aligned, one digit at a time, and leaves out the digits that will roll. */
  const figure = (g, s, x, y, skip, bold) => [...s].forEach((ch, i) => { if (!skip?.includes(i)) text(g, ch, x - (s.length - i - 0.5) * adv, y, num, { weight: bold ? 660 : 520, font: 'GeistMono', track: 0 }); });
  const rolls = [];
  const roll = (s, next, x, i, bold) => { const changed = [...s].map((c, n) => (c === next[n] ? -1 : n)).filter((n) => n >= 0); for (const n of changed) rolls.push([s[n], next[n], x - (s.length - n - 0.5) * adv, line(i), bold]); return changed; };
  const skips = { '31a': roll('1,842,600.00', '1,842,625.00', right.a, 0), '31b': roll('221,112.00', '221,115.00', right.b, 0), '34a': roll('2,526,850.00', '2,526,875.00', right.a, 3, true), '34b': roll('221,112.00', '221,115.00', right.b, 3, true) };
  const front = sheet(w - 0.02, h - 0.02, (g) => {
    g.translate(-0.01, -0.01);
    g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, 9, 9);
    g.strokeStyle = INK; g.lineWidth = 0.01; g.strokeRect(L, 0.09, w - L * 2, 0.62);
    g.fillStyle = INK; g.fillRect(0.79, 0.09, 0.01, 0.62);
    text(g, 'BIR Form No.', 0.13, 0.21, 0.058, { weight: 540, align: 'left' }); text(g, '2550Q', 0.12, 0.45, 0.215, { weight: 780, align: 'left', track: -0.045 }); text(g, 'April 2024 (ENCS)', 0.13, 0.6, 0.058, { weight: 540, align: 'left' });
    text(g, 'Quarterly Value-Added Tax', (0.8 + R) / 2, 0.38, 0.115, { weight: 700, track: -0.024 }); text(g, '(VAT) Return', (0.8 + R) / 2, 0.51, 0.115, { weight: 700, track: -0.024 });
    text(g, 'Registered name', L, 0.84, 0.06, { weight: 460, align: 'left', color: '#6c6c72' }); text(g, 'Bituin Trading', L, 0.935, 0.082, { weight: 600, align: 'left' });
    text(g, 'Quarter ended', 1.2, 0.84, 0.06, { weight: 460, align: 'left', color: '#6c6c72' }); text(g, '31 December 2026', 1.2, 0.935, 0.082, { weight: 600, align: 'left' });
    g.fillStyle = INK; g.fillRect(L, 1.03, w - L * 2, 0.135); text(g, 'Part IV. Details of VAT Computation', L + 0.05, 1.122, 0.07, { weight: 560, align: 'left', color: '#ffffff' });
    text(g, 'Total Sales and', L, 1.265, 0.058, { weight: 640, align: 'left' }); text(g, 'Output Tax', L, 1.345, 0.058, { weight: 640, align: 'left' });
    text(g, 'A. Sales for', right.a, 1.265, 0.058, { weight: 460, align: 'right', color: '#5c5c63' }); text(g, 'the Quarter', right.a, 1.345, 0.058, { weight: 460, align: 'right', color: '#5c5c63' });
    text(g, 'B. Output Tax', right.b, 1.265, 0.058, { weight: 460, align: 'right', color: '#5c5c63' }); text(g, 'for the Quarter', right.b, 1.345, 0.058, { weight: 460, align: 'right', color: '#5c5c63' });
    g.fillStyle = INK; g.fillRect(L, top - 0.02, w - L * 2, 0.008);
    rows.forEach(([no, name, a, b], i) => {
      const y = top + i * rowH, bold = i === 3;
      g.fillStyle = bold ? '#55555b' : '#dddde0'; g.fillRect(L, y + rowH - 0.004, w - L * 2, bold ? 0.008 : 0.005);
      text(g, no, L, y + rowH / 2 + 0.028, 0.08, { weight: bold ? 640 : 460, align: 'left', color: '#5c5c63' });
      name.forEach((l, n) => text(g, l, L + 0.15, y + rowH / 2 + 0.028 + (name.length > 1 ? n * 0.1 - 0.05 : 0), 0.08, { weight: bold ? 640 : 480, align: 'left', track: -0.015 }));
      figure(g, a, right.a, line(i), skips[`${no}a`], bold); if (b) figure(g, b, right.b, line(i), skips[`${no}b`], bold);
    });
  }, 720);
  const old = [], fresh = [];
  const board = live(mesh(box(w, h, 0.03, 0.01, 2), C.card, [0, h / 2, -0.017]), at(front, 0, h / 2, 0));
  for (const [a, b, x, y, bold] of rolls) for (const [ch, list, color] of [[a, old, INK], [b, fresh, RED]]) {
    const m = inkPlane(adv * 1.05, num * 1.35, (g) => text(g, ch, adv * 0.525, num * 1.02, num, { weight: bold || list === fresh ? 660 : 520, font: 'GeistMono', track: 0, color: '#fff' }), color, 1100);
    m.position.set(x - w / 2, h - y + num * 1.02 - (num * 1.35) / 2, 0.004);
    list.push(m); board.add(m);
  }
  return { board, w, h, roll(k) { old.forEach((m, i) => { m.material.uniforms.uRise.value = out(ramp(k, i * 0.05, i * 0.05 + 0.34), 3); }); fresh.forEach((m, i) => { m.material.uniforms.uRise.value = out(ramp(k, i * 0.05, i * 0.05 + 0.34), 3) - 1; }); } };
}

export function books() {
  const cx = -0.79, cz = -1.5, arm = 0.76, top = 1.66;
  const base = lathe(soft([[0, 0], [0.46, 0, 0.03], [0.46, 0.07, 0.03], [0.33, 0.13, 0.05], [0.12, 0.2, 0.08], [0.062, 0.4, 0.1], [0.05, top - 0.04, 0.02], [0, top - 0.04]], 0.04, 6), 96);
  const beam = live(mesh(extrude(rounded([[-arm - 0.05, -0.012], [-arm - 0.05, 0.04], [-0.12, 0.075], [0.12, 0.075], [arm + 0.05, 0.04], [arm + 0.05, -0.012], [0.12, -0.05], [-0.12, -0.05]], 0.02), 0.075, 0.012, 3), C.white), mesh(cyl(0.07, 0.13, 40), C.chrome, [0, 0.012, 0], [Math.PI / 2, 0, 0]));
  const star = mesh(facetStar(0.36, 0.16), C.red, [cx, top + 0.3, cz]);
  const dish = lathe(soft([[0, 0], [0.25, 0, 0.1], [0.4, 0.07, 0.02], [0.38, 0.087, 0.01], [0.24, 0.024, 0.1], [0, 0.024]], 0.03, 5), 96), H = 1.02;
  const cord = (a) => { const p = V(Math.cos(a) * 0.38, 0.085, Math.sin(a) * 0.38), q = V(0, H, 0), d = q.clone().sub(p), m = mesh(cyl(0.0065, d.length(), 8), C.grey, p.clone().add(q).multiplyScalar(0.5).toArray()); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const pan = () => live(mesh(dish, C.chrome), [0.52, 2.62, 4.71].map(cord));
  const left = pan(), right = pan();
  const cash = weight('28.00', 0.64, 0.34, C.white, INK), sales = weight('25.00', 0.62, 0.32, C.white, INK), vat = weight('3.00', 0.48, 0.28, C.red, '#ffffff');
  // the return: it rises in front of the scale
  const form = taxForm();
  form.board.position.set(cx, 0, -0.62);
  const g = group(room(), mesh(base, C.white, [cx, 0, cz]), star, at(beam, cx, top, cz), left, right, cash, sales, vat, form.board, mesh(box(form.w + 0.06, 0.014, 0.1, 0.004, 2), C.slot, [cx, 0.004, -0.63]));
  // the beam: a pendulum pushed by the weights as they land, worked out once and looked up later
  const lands = [0, BEAT, BEAT * 2], torque = (t) => (t > lands[0] ? 1 : 0) - (t > lands[1] ? 25 / 28 : 0) - (t > lands[2] ? 3 / 28 : 0);
  const table = [], dt = 1 / 480;
  for (let i = 0, th = 0, w = 0; i < 480 * 9; i++) { table.push(th); w += (torque(i * dt) * 7.4 - th * 34 - w * 4.6) * dt; th += w * dt; }
  const angle = (k) => { if (k <= 0) return 0; const x = Math.min(k / dt, table.length - 2), i = Math.floor(x); return mix(table[i], table[i + 1], x - i); };
  return {
    g, form,
    /** `k`: time since the first weight landed. `f`: time since the form was called for. `n`: since its figures changed. */
    play(t, k, { f = -9, n = -9 } = {}) {
      const th = angle(k) + 0.004 * Math.sin(t * 1.1);
      beam.rotation.z = th;
      const px = Math.cos(th) * arm, py = Math.sin(th) * arm;
      left.position.set(cx - px, top - py - H + 0.01, cz); right.position.set(cx + px, top + py - H + 0.01, cz);
      left.rotation.z = -0.32 * (angle(k) - angle(k - 0.09)); right.rotation.z = left.rotation.z;
      const place = (m, pan, dx, dy, land, turn) => { m.position.set(pan.position.x + dx, pan.position.y + 0.022 + dy + drop(k, land, 2.6, { g: 22, bounce: 0.16, times: 2 }), cz); m.rotation.y = turn; m.visible = k > land - 0.55; };
      place(cash, left, 0, 0, lands[0], 0.05); place(sales, right, -0.01, 0, lands[1], -0.06); place(vat, right, 0.02, 0.32, lands[2], 0.1);
      const up = spring(f, 1.05, 0.8);
      form.board.position.y = mix(-form.h - 0.05, 0.03, up);
      form.board.rotation.x = -0.012 - 0.09 * Math.exp(-Math.max(0, f) * 5) * Math.cos(Math.max(0, f) * 9);
      form.board.visible = f > 0;
      form.roll(n);
    },
  };
}
