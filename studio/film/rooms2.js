/** The other six rooms. Same rules as rooms.js: the paper runs down or up at x = -0.98, everything else stands to its right. */
import { barcode, facetStar, inkStar, label, print, starShape } from '../src/kit.js';
import { carton, pallet, truck } from '../src/scenes.js';
import { rng, THREE } from './engine.js';
import { BEAT, clamp, drop, go, inOut, into, mix, out, ramp, smooth, spring } from './ease.js';
import { blankTin, INK, live, rounded, sachet, sheet, text, tin, V } from './parts.js';
import { at, box, C, cyl, extrude, group, lathe, mesh, RED, ROOM, room, roundRect, soft } from './set.js';

const LEFT = { slots: [-0.98, -0.98] }, HALF = Math.PI / 2, TAU = Math.PI * 2;
/** A straight round bar between two points. */
function bar(a, b, r = 0.012, material = C.grey, seg = 10) {
  const p = V(...a), q = V(...b), d = q.clone().sub(p), m = mesh(cyl(r, d.length(), seg), material, p.clone().add(q).multiplyScalar(0.5).toArray());
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
/** A square bar between two points. */
function beam(a, b, w = 0.03, material = C.white) {
  const p = V(...a), q = V(...b), d = q.clone().sub(p), m = mesh(new THREE.BoxGeometry(w, d.length(), w), material, p.clone().add(q).multiplyScalar(0.5).toArray());
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}

/* ---- 4. HR and payroll: the bundy clock ---- */

const punchCard = (red) => {
  const w = 0.5, h = 0.8;
  return sheet(w, h, (g) => {
    g.fillStyle = red ? RED : '#f8f7f5'; g.fillRect(0, 0, 1, 1); const ink = red ? '#ffffff' : INK, rule = red ? 'rgba(255,255,255,.55)' : '#c9c9ce';
    inkStar(g, 0.085, 0.095, 0.095, ink); text(g, 'DTR', w - 0.05, 0.12, 0.085, { weight: 760, align: 'right', color: ink });
    g.fillStyle = rule; for (let i = 0; i < 6; i++) g.fillRect(0.05, 0.22 + i * 0.105, w - 0.1, 0.007);
    g.fillRect(0.185, 0.22, 0.006, 0.525); g.fillRect(0.325, 0.22, 0.006, 0.525);
    for (let i = 0; i < 5; i++) text(g, String(15 + i), 0.115, 0.3 + i * 0.105, 0.055, { weight: 560, color: ink, font: 'GeistMono' });
    for (let i = 0; i < (red ? 3 : 4); i++) { text(g, '8:00', 0.255, 0.3 + i * 0.105, 0.045, { weight: 560, color: ink, font: 'GeistMono' }); text(g, '5:00', 0.395, 0.3 + i * 0.105, 0.045, { weight: 560, color: ink, font: 'GeistMono' }); }
  }, 520, { side: THREE.DoubleSide, roughness: 0.8 });
};
export function payroll() {
  const x = 0.42, z = -2.06, cy = 2.02, r = 0.58;
  const body = mesh(extrude(rounded([[-0.78, 0.5], [-0.78, 2.4], [-0.56, 2.78], [0.56, 2.78], [0.78, 2.4], [0.78, 0.5], [0.64, 0.36], [-0.64, 0.36]], 0.16), 0.66, 0.05, 6), C.white, [x, 0, z - 0.33]);
  const dial = mesh(new THREE.CircleGeometry(r, 96), label(print(2, 2, (g) => {
    g.fillStyle = '#fbfaf8'; g.fillRect(0, 0, 2, 2); g.translate(1, 1); g.fillStyle = INK;
    for (let i = 0; i < 60; i++) { g.save(); g.rotate((i / 60) * TAU); const big = i % 5 === 0; g.fillRect(big ? -0.024 : -0.008, -0.93, big ? 0.048 : 0.016, big ? 0.15 : 0.06); g.restore(); }
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * TAU; text(g, String(i), Math.sin(a) * 0.65, -Math.cos(a) * 0.65 + 0.065, 0.19, { weight: 660, track: -0.04 }); }
    inkStar(g, 0, -0.33, 0.2, INK);
  }, 420), { roughness: 0.6 }), [x, cy, z + 0.012]);
  const rim = mesh(new THREE.TorusGeometry(r + 0.03, 0.045, 20, 120), C.chrome, [x, cy, z + 0.02]);
  const hand = (len, w, tail, material, depth) => live(at(group(mesh(extrude(rounded([[-w / 2, -tail], [-w * 0.32, len], [w * 0.32, len], [w / 2, -tail]], w * 0.3), 0.014, 0.003, 2), material)), 0, 0, 0));
  const hour = hand(0.31, 0.055, 0.08, C.ink), minute = hand(0.46, 0.04, 0.1, C.ink), second = hand(0.5, 0.02, 0.15, C.red);
  second.add(mesh(cyl(0.045, 0.02, 40), C.red, [0, 0, 0.004], [HALF, 0, 0]));
  hour.position.set(x, cy, z + 0.035); minute.position.set(x, cy, z + 0.052); second.position.set(x, cy, z + 0.07);
  const slotY = 0.74, plate = group(mesh(box(0.78, 0.2, 0.06, 0.025, 4), C.chrome, [x, slotY, z + 0.03]), mesh(box(0.6, 0.05, 0.05, 0.012, 3), C.slot, [x, slotY + 0.02, z + 0.045]));
  const face = punchCard(true); face.scale.setScalar(0.86);
  const card = live(face);
  const rack = group(mesh(box(0.6, 2.4, 0.05, 0.02, 3), C.white, [1.56, 1.58, -2.68]));
  for (let i = 0; i < 5; i++) {
    const y = 0.56 + i * 0.45;
    rack.add(mesh(box(0.58, 0.2, 0.16, 0.02, 3), C.pale, [1.56, y, -2.58]));
    if (i !== 3) { const c = punchCard(false); c.position.set(1.56, y + 0.12, -2.56); c.rotation.x = -0.06; rack.add(c); }
  }
  const machine = live(body, dial, rim, plate, hour, minute, second);
  const g = group(room(LEFT), machine, card, rack);
  return {
    g,
    play(t, k, { again = 1e9 } = {}) {
      if (t > again - 0.5) k = Math.min(t - again, 9);
      const hit = k - 0.22, kick = hit > 0 ? Math.exp(-hit * 16) * Math.sin(hit * 60) : 0;
      machine.position.set(0, -0.022 * kick, 0);
      const down = k < 0.22 ? into(ramp(k, 0, 0.22), 2) : 1 - spring(k - 0.52, 1.5, 0.75);
      card.position.set(x, slotY + 0.4 - 0.4 * down + (t > again - 0.5 ? 0 : 0.5 * into(1 - ramp(k, -0.12, 0.1), 2)), z + 0.078 + 0.05 * (1 - down));
      card.rotation.set(-0.05 * (1 - down), 0, 0.02 * Math.sin(t * 2) * (1 - down));
      const tick = Math.floor(t / BEAT) + spring(t % BEAT, 4.5, 0.42);
      second.rotation.z = -(tick / 24) * TAU - 0.4;
      minute.rotation.z = -TAU * (0.0 + 0.0167 * (hit > 0 ? spring(hit, 3, 0.5) : 0)) - TAU * 0.0; hour.rotation.z = -TAU * (8 / 12);
    },
  };
}

/* ---- 5. manufacturing: plain tins in, red tins out ---- */

function gear(teeth, r, bore = 0.3) {
  const s = new THREE.Shape(), n = teeth, h = r * 0.17;
  for (let i = 0; i < n; i++) for (const [f, q] of [[0, r - h], [0.24, r - h], [0.32, r + h * 0.45], [0.66, r + h * 0.45], [0.74, r - h]]) { const a = ((i + f) / n) * TAU; s[i || f ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  s.closePath();
  s.holes.push(new THREE.Path().absarc(0, 0, r * bore * 0.42, 0, TAU, true));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; s.holes.push(new THREE.Path().absarc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.16, 0, TAU, true)); }
  return extrude(s, 0.12, 0.016, 3);
}
export function making() {
  const top = 0.82, z = -1.4, R = 0.19, H = 0.41, gap = 0.47, mx = 0.68;
  const small = (m) => { m.scale.set(R / 0.542, H / 1.17, R / 0.542); return m; };
  const belt = group(mesh(box(2.3, 0.15, 0.6, 0.07, 6), C.steel, [0.79, top - 0.075, z]), mesh(box(2.2, 0.17, 0.05, 0.02, 3), C.white, [0.79, top - 0.085, z + 0.325]), mesh(box(2.2, 0.17, 0.05, 0.02, 3), C.white, [0.79, top - 0.085, z - 0.325]),
    [-0.12, 1.7].flatMap((x) => [1, -1].map((s) => mesh(box(0.08, top - 0.14, 0.08, 0.02, 3), C.white, [x, (top - 0.14) / 2, z + s * 0.3]))), [-0.22, 0.06, 0.2, 1.2, 1.5, 1.8].map((x) => mesh(cyl(0.03, 0.02, 28), C.chrome, [x, top - 0.085, z + 0.355], [HALF, 0, 0])));
  const housing = live(
    mesh(extrude(rounded([[-0.4, 0.2], [-0.4, 1.5], [-0.24, 1.72], [0.24, 1.72], [0.4, 1.5], [0.4, 0.2]], 0.1), 1.02, 0.04, 5), C.white, [0, 0, 0]),
    mesh(box(0.012, 0.62, 0.52, 0.004, 2), C.slot, [-0.402, 1.06, 0]), mesh(box(0.012, 0.62, 0.52, 0.004, 2), C.slot, [0.402, 1.06, 0]),
    mesh(extrude(starShape(0.5), 0.03, 0.008, 3), C.red, [0, 1.2, 0.52]), mesh(box(0.54, 0.02, 0.02, 0.006, 2), C.grey, [0, 0.72, 0.51]),
    mesh(cyl(0.17, 0.05, 48), C.grey, [0, 1.735, 0]),
  );
  housing.position.set(mx, 0, z);
  const piston = live(mesh(cyl(0.055, 0.7, 32), C.chrome, [0, 0.1, 0]), mesh(box(0.34, 0.13, 0.34, 0.04, 4), C.red, [0, 0.46, 0]));
  piston.position.set(mx, 1.75, z);
  const g1 = live(mesh(gear(16, 0.5), C.white)), g2 = live(mesh(gear(10, 0.3125), C.grey));
  g1.position.set(0.24, 2.3, -2.6); g2.position.set(1.02, 2.5, -2.6);
  const hubs = [mesh(cyl(0.05, 0.26, 24), C.chrome, [0.24, 2.3, -2.62], [HALF, 0, 0]), mesh(cyl(0.04, 0.26, 24), C.chrome, [1.02, 2.5, -2.62], [HALF, 0, 0])];
  const n = 6, plain = Array.from({ length: n }, () => live(small(blankTin()))), done = Array.from({ length: n }, () => live(small(tin(72))));
  const g = group(room(LEFT), belt, housing, piston, g1, g2, hubs, plain, done);
  return {
    g,
    play(t, k) {
      // one step of the belt on every beat, and a press while it stands still
      const u = Math.max(0, k) / BEAT, i = Math.floor(u), f = u - i, walk = i + inOut(clamp(f / 0.52));
      const press = k <= 0 ? 0 : f > 0.52 ? Math.sin(clamp((f - 0.52) / 0.4) * Math.PI) : 0;
      piston.position.y = 1.75 - 0.26 * press;
      housing.scale.set(1 + 0.022 * press, 1 - 0.03 * press, 1 + 0.022 * press);
      const spin = 0.5 * walk;
      g1.rotation.z = -spin; g2.rotation.z = spin * 1.6 + 0.06;
      for (let j = 0; j < n; j++) {
        const x = -0.49 + (((j + walk) % n) + n) % n * gap, inside = x > mx;
        for (const [m, on] of [[plain[j], !inside], [done[j], inside]]) { m.position.set(x, top + 0.002, z); m.rotation.y = 0.5 * Math.sin(j * 9.1); m.visible = on && x > -0.4 && x < 1.9 && Math.abs(x - mx) > 0.02; }
      }
    },
  };
}

/* ---- 6. buying: the delivery ---- */

export function buying() {
  const lorry = live(truck()), s = 0.52;
  lorry.scale.setScalar(s);
  const pad = pallet(2.3, 1.5); pad.scale.setScalar(0.56);
  const load = group(pad, at(carton(0.6, 0.38, 0.42, C.card), -0.31, 0.17, 0.12, 0.03), at(carton(0.56, 0.38, 0.42, C.card), 0.32, 0.17, 0.1, -0.04), at(carton(0.6, 0.38, 0.38, C.card, { tag: false }), -0.29, 0.17, -0.27), at(carton(0.6, 0.38, 0.38, C.card, { tag: false }), 0.32, 0.17, -0.27));
  const second = live(carton(0.54, 0.34, 0.42, C.white)), parcel = live(carton(0.46, 0.34, 0.4, C.red)), third = live(carton(0.42, 0.28, 0.36, C.card));
  const px = 1.14, pz = -0.62, g = group(room(LEFT), lorry, at(load, px, 0, pz, -0.1), second, parcel, third);
  return {
    g,
    play(t, k, { extra = 1e9 } = {}) {
      third.position.set(px - 0.2, 0.905 + drop(t, extra, 1.6, { g: 20, bounce: 0.22, times: 2 }), pz + 0.06); third.rotation.y = 0.24; third.visible = t > extra - 0.4;
      // it rolls out from behind the paper, brakes and settles on its springs
      const f = ramp(k, -0.3, 0.62), x = mix(-1.05, 0.64, out(f, 2.4)), stop = k - 0.5;
      lorry.position.set(x, 0, -1.98);
      lorry.rotation.z = stop > 0 ? -0.02 * Math.exp(-stop * 5) * Math.sin(stop * 17) : -0.006 * f;
      const a = drop(k, 0.62, 2.1, { g: 20, bounce: 0.2, times: 2 }), b = drop(k, 0.92, 2.1, { g: 20, bounce: 0.22, times: 2 });
      second.position.set(px - 0.26, 0.56 + a, pz + 0.06); second.rotation.y = 0.05; second.visible = k > 0.2;
      parcel.position.set(px + 0.27, 0.56 + b, pz + 0.05); parcel.rotation.y = -0.22; parcel.visible = k > 0.5;
    },
  };
}

/* ---- 7. assets: the electric fan, tagged ---- */

export function assets() {
  const x = 0.42, z = -1.5, cy = 1.78, R = 0.78;
  const stand = group(mesh(lathe(soft([[0, 0], [0.46, 0, 0.03], [0.46, 0.06, 0.04], [0.1, 0.13, 0.08], [0.045, 0.3, 0.06], [0.04, 1.4, 0.01], [0, 1.4]], 0.03, 6), 72), C.white, [x, 0, z]), mesh(cyl(0.065, 0.14, 40), C.grey, [x, 0.9, z]), [-0.09, 0, 0.09].map((d) => mesh(box(0.05, 0.035, 0.05, 0.012, 3), C.grey, [x + d, 0.115, z + 0.27], [0.18, 0, 0])));
  const wire = (r, y, tube = 0.009) => mesh(new THREE.TorusGeometry(r, tube, 8, 90), C.chrome, [0, 0, y]);
  const cage = group(wire(R, 0.05, 0.022), wire(R * 0.66, 0.165), wire(R * 0.36, 0.2), wire(R, -0.06, 0.012));
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU, c = Math.cos(a), d = Math.sin(a), at = (r, q) => [c * r, d * r, q];
    cage.add(bar(at(0.14, 0.215), at(R * 0.5, 0.192), 0.0055, C.chrome, 6), bar(at(R * 0.5, 0.192), at(R * 0.84, 0.13), 0.0055, C.chrome, 6), bar(at(R * 0.84, 0.13), at(R, 0.05), 0.0055, C.chrome, 6));
    if (i % 2) cage.add(bar(at(R, -0.05), at(0.16, -0.17), 0.0055, C.chrome, 6));
  }
  cage.add(mesh(cyl(0.15, 0.025, 48), C.white, [0, 0, 0.222], [HALF, 0, 0]), mesh(extrude(starShape(0.17), 0.012, 0.003, 2), C.ink, [0, 0, 0.24]));
  const motor = mesh(lathe(soft([[0, -0.42], [0.15, -0.4, 0.08], [0.19, -0.2, 0.08], [0.17, -0.06, 0.02], [0, -0.06]], 0.05, 6), 56), C.white, [0, 0, 0], [HALF, 0, 0]);
  const blade = new THREE.Shape();
  blade.moveTo(0.06, -0.09); blade.bezierCurveTo(0.28, -0.32, 0.6, -0.3, 0.68, -0.08); blade.bezierCurveTo(0.7, 0.1, 0.5, 0.2, 0.3, 0.17); blade.bezierCurveTo(0.2, 0.15, 0.1, 0.12, 0.06, 0.09); blade.closePath();
  const fins = live(mesh(cyl(0.12, 0.12, 40), C.red, [0, 0, 0.03], [HALF, 0, 0]), [0, 1, 2].map((i) => { const m = mesh(extrude(blade, 0.02, 0.006, 2), C.gloss); m.rotation.set(0.42, 0, 0); return at(group(m), 0, 0, 0.03); }).map((q, i) => { q.rotation.z = (i / 3) * TAU; return q; }));
  const head = live(motor, cage, fins);
  head.position.set(x, cy - 0.18 + 0.02, z);
  // its tag, on a string
  const tw = 0.36, th = 0.5, tag = live(bar([0, 0, 0], [0, -0.3, 0], 0.005, C.ink, 6), at(group(mesh(extrude(rounded([[-tw / 2, -th], [-tw / 2, -0.09], [-0.07, 0], [0.07, 0], [tw / 2, -0.09], [tw / 2, -th]], 0.03), 0.016, 0.004, 2), C.card), at(sheet(tw - 0.04, th - 0.13, (g) => { g.fillStyle = '#f8f7f5'; g.fillRect(0, 0, 1, 1); barcode(g, 0.03, 0.03, tw - 0.1, 0.14, 419); text(g, 'AST-00014', (tw - 0.04) / 2, 0.25, 0.055, { weight: 600, font: 'GeistMono' }); g.fillStyle = RED; g.fillRect(0, 0.31, 1, 0.06); }, 900), 0, -th / 2 - 0.045, 0.0095)), 0, -0.29, 0));
  // a desk with a laptop
  const desk = group(mesh(box(0.92, 0.06, 0.72, 0.02, 3), C.white, [0, 0.93, 0]), [-0.38, 0.38].flatMap((d) => [-0.28, 0.28].map((e) => mesh(box(0.05, 0.9, 0.05, 0.015, 3), C.white, [d, 0.45, e]))), mesh(box(0.8, 0.26, 0.6, 0.02, 3), C.pale, [0, 0.76, 0]), mesh(box(0.2, 0.025, 0.02, 0.008, 2), C.chrome, [0, 0.78, 0.31]));
  const lid = group(mesh(box(0.66, 0.44, 0.022, 0.012, 3), C.grey, [0, 0.22, 0]), at(sheet(0.61, 0.38, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1, 1); g.fillStyle = '#f0f0f1'; g.fillRect(0, 0, 0.13, 1); inkStar(g, 0.065, 0.045, 0.05, RED); g.fillStyle = '#c9c9ce'; for (let i = 0; i < 6; i++) g.fillRect(0.03, 0.1 + i * 0.04, 0.07, 0.01);
    g.fillStyle = INK; g.fillRect(0.16, 0.04, 0.17, 0.022); g.fillStyle = '#d5d5d9'; for (let i = 0; i < 6; i++) { g.fillRect(0.16, 0.12 + i * 0.04, 0.42, 0.003); g.fillRect(0.16, 0.1 + i * 0.04, 0.1 + ((i * 7) % 4) * 0.03, 0.01); g.fillRect(0.5, 0.1 + i * 0.04, 0.08, 0.01); }
  }, 700, { roughness: 0.3 }), 0, 0.22, 0.013));
  lid.rotation.x = -0.24; lid.position.set(0, 0.978, -0.12);
  desk.add(mesh(box(0.66, 0.022, 0.44, 0.01, 3), C.grey, [0, 0.971, 0.1]), mesh(box(0.56, 0.004, 0.2, 0.002, 1), C.steel, [0, 0.983, 0.04]), lid);
  const g = group(room(LEFT), stand, head, tag, at(desk, 1.46, 0, -2.12, -0.12));
  const speed = (k) => { const a = 1.1; return k <= 0 ? 0 : k < a ? (k * k) / (2 * a) : k - a / 2; }; // turns so far, as a share of full speed
  return {
    g,
    play(t, k) {
      fins.rotation.z = -speed(k) * TAU * 2.3 - 0.3;
      const on = smooth(clamp(k / 1.2)), yaw = -0.12 + on * 0.34 * Math.sin((k * TAU) / 5.2);
      head.rotation.y = yaw;
      tag.position.set(x + Math.sin(yaw) * 0.05 + Math.cos(yaw) * 0.3, cy - 0.16 - R * 0.92, z + 0.06 - Math.sin(yaw) * 0.3);
      tag.rotation.set(-0.12 * on - 0.1 * on * Math.sin(t * 5.1), yaw * 0.6 + 0.12 * Math.sin(t * 1.9), 0.05 * Math.sin(t * 3.3));
    },
  };
}

/* ---- 8. projects: the crane sets the next floor ---- */

export function projects() {
  const bx = 0.26, bz = -1.55, bw = 1.2, bd = 0.86, fl = 0.46;
  const floor = (y, material = C.white) => mesh(box(bw, 0.07, bd, 0.012, 3), material, [bx, y, bz]);
  const posts = (y) => [-1, 0, 1].flatMap((i) => [-1, 1].map((j) => mesh(box(0.07, fl - 0.07, 0.07, 0.01, 2), C.pale, [bx + i * (bw / 2 - 0.08), y + 0.035 + (fl - 0.07) / 2, bz + j * (bd / 2 - 0.08)])));
  const walls = [[-0.28, 0], [0.28, 1]].map(([dx, lv]) => mesh(box(0.42, fl - 0.09, 0.03, 0.008, 2), C.card, [bx + dx, 0.035 + lv * fl + fl / 2, bz + bd / 2 - 0.1]));
  const building = group(floor(0.035), posts(0.035), floor(0.035 + fl), posts(0.035 + fl), floor(0.035 + fl * 2), posts(0.035 + fl * 2), walls);
  const land = 0.035 + fl * 3;
  // a tower crane
  const mx = 1.5, m = 0.11, crane = group(mesh(box(0.56, 0.12, 0.56, 0.02, 3), C.grey, [mx, 0.06, bz]));
  const lattice = (from, to, w, n, axis) => { // axis: 'y' for the mast, 'x' for the arms
    const P = (s, i, j) => (axis === 'y' ? [mx + i * w, s, bz + j * w] : [s, 2.5 + i * w, bz + j * w]);
    const out = [];
    for (const i of [-1, 1]) for (const j of [-1, 1]) out.push(beam(P(from, i, j), P(to, i, j), 0.026));
    for (let k = 0; k < n; k++) { const a = mix(from, to, k / n), b = mix(from, to, (k + 1) / n), s = k % 2 ? 1 : -1; for (const j of [-1, 1]) out.push(beam(P(a, -s, j), P(b, s, j), 0.016)); for (const i of [-1, 1]) out.push(beam(P(a, i, -s), P(b, i, s), 0.016)); for (const j of [-1, 1]) out.push(beam(P(b, -1, j), P(b, 1, j), 0.014)); }
    return out;
  };
  crane.add(...lattice(0.1, 2.38, m, 12, 'y'));
  crane.add(...lattice(-0.55, 1.94, 0.065, 15, 'x'));
  crane.add(mesh(box(0.3, 0.3, 0.34, 0.03, 4), C.white, [mx - 0.02, 2.24, bz + 0.2]), mesh(box(0.2, 0.14, 0.01, 0.004, 2), C.ink, [mx - 0.02, 2.28, bz + 0.375]), mesh(box(0.24, 0.3, 0.26, 0.02, 3), C.grey, [1.83, 2.34, bz]), beam([mx, 2.56, bz], [mx, 2.86, bz], 0.04), bar([mx, 2.85, bz], [0.1, 2.57, bz], 0.008), bar([mx, 2.85, bz], [1.86, 2.57, bz], 0.008));
  const trolley = live(mesh(box(0.2, 0.07, 0.2, 0.015, 3), C.ink));
  const rope = live(mesh(cyl(0.007, 1, 8), C.ink, [0.03, -0.5, 0]), mesh(cyl(0.007, 1, 8), C.ink, [-0.03, -0.5, 0]));
  const slab = live(mesh(box(bw, 0.085, bd, 0.014, 3), C.red)), hook = live(mesh(box(0.12, 0.1, 0.09, 0.02, 3), C.ink, [0, 0.42, 0]), [-1, 1].flatMap((i) => [-1, 1].map((j) => bar([i * (bw / 2 - 0.1), 0.04, j * (bd / 2 - 0.1)], [0, 0.38, 0], 0.006, C.ink, 6))));
  const g = group(room(LEFT), building, crane, trolley, rope, slab, hook);
  return {
    g,
    play(t, k) {
      const ride = go(k, -0.5, 0.3, inOut), off = go(k, 2.2, 3.4, inOut), x = mix(mix(0.78, bx, ride), 0.7, go(k, 3, 5.4, inOut)), high = 1.78;
      const y = k < 0.25 ? high : k < 0.8 ? mix(high, land, smooth(ramp(k, 0.25, 0.8))) : land;
      const swing = 0.05 * Math.exp(-Math.max(0, k + 0.2) * 1.7) * Math.sin((k + 0.5) * 7) * (k < 0.8 ? 1 : 0);
      trolley.position.set(x, 2.4, bz);
      slab.position.set(k < 0.8 ? x + swing * 0.8 : bx, y, bz); slab.rotation.z = swing * 0.35;
      const lifted = y + 0.36 * off;
      hook.position.set(x + swing * 0.8, lifted, bz); hook.rotation.z = swing * 0.35 + 0.05 * off * Math.sin(k * 3.4) * Math.exp(-Math.max(0, k - 5.4)); hook.scale.x = hook.scale.z = 1 - 0.45 * off;
      const top = 2.38, low = lifted + 0.45;
      rope.position.set(x, top, bz); rope.scale.set(1, top - low, 1); rope.rotation.z = swing * 0.7;
    },
  };
}

/* ---- 9. selling: the sari-sari store opens ---- */

export function selling() {
  const x = 0.72, z = -1.9, W = 2.36, ww = 1.86, wy = 0.92, wh = 1.02;
  const wall = roundRect(W, 2.86, 0.02, -W / 2, 0);
  wall.holes.push(roundRect(ww, wh, 0.02, -ww / 2, wy, THREE.Path));
  const facade = mesh(extrude(wall, 0.09, 0.01, 2), C.white, [x, 0.02, z]);
  const planks = Array.from({ length: 9 }, (_, i) => mesh(box(0.215, 0.74, 0.03, 0.01, 2), C.card, [x - 0.98 + i * 0.245, 0.41, z + 0.055]));
  const ledge = mesh(box(ww + 0.24, 0.07, 0.46, 0.02, 3), C.white, [x, wy - 0.03, z + 0.16]);
  const bars = Array.from({ length: 10 }, (_, i) => mesh(cyl(0.011, wh, 12), C.grey, [x - ww / 2 + ((i + 0.5) / 10) * ww, wy + wh / 2, z]));
  const shelves = [0.06, 0.5].map((y) => mesh(box(ww, 0.03, 0.4, 0.006, 2), C.white, [x, wy + y, z - 0.42]));
  // what it sells
  const goods = new THREE.Group(), r = rng(4), jar = lathe(soft([[0, 0], [0.12, 0, 0.02], [0.13, 0.2, 0.05], [0.09, 0.26, 0.02], [0.1, 0.27, 0.005], [0.1, 0.32, 0.01], [0, 0.32]], 0.02, 4), 40);
  for (let i = 0; i < 7; i++) goods.add(mesh(jar, i % 3 ? C.white : C.pale, [x - 0.78 + i * 0.26, wy + 0.075, z - 0.32]));
  for (let i = 0; i < 8; i++) { const c = tin(40); c.scale.set(0.17, 0.2, 0.17); c.position.set(x - 0.8 + i * 0.225, wy + 0.515, z - 0.34); c.rotation.y = (r() - 0.5) * 0.7; goods.add(c); }
  const hung = [-0.7, -0.4, 0.42, 0.72].map((d, i) => live(...[0, 1].map((k) => { const m = sachet(i + 1); m.scale.setScalar(0.15); m.position.set(0, -0.13 - k * 0.24, 0); return m; }))).map((q, i) => at(q, x + [-0.7, -0.4, 0.42, 0.72][i], wy + wh - 0.01, z + 0.09));
  // the awning: nine stripes with a scalloped edge
  const n = 9, sw = (W + 0.06) / n, L = 0.86, awning = live(), drops = live();
  for (let i = 0; i < n; i++) {
    const m = i % 2 ? C.card : C.redMatte, px = -W / 2 - 0.03 + sw * (i + 0.5);
    awning.add(mesh(box(sw + 0.001, 0.024, L, 0.004, 1), m, [px, 0, L / 2]));
    const s = new THREE.Shape(); s.moveTo(-sw / 2, 0); s.lineTo(-sw / 2, -0.09); s.absarc(0, -0.09, sw / 2, Math.PI, TAU, false); s.lineTo(sw / 2, 0); s.closePath();
    drops.add(mesh(extrude(s, 0.022, 0.003, 1), m, [px, 0, 0]));
  }
  const ay = wy + wh + 0.17, az = z + 0.06;
  const name = at(sheet(2.1, 0.34, (g) => { g.fillStyle = '#f6f5f3'; g.fillRect(0, 0, 3, 1); inkStar(g, 0.17, 0.17, 0.2, RED); inkStar(g, 1.93, 0.17, 0.2, RED); text(g, 'ALING NENA STORE', 1.05, 0.226, 0.158, { weight: 800, track: -0.02 }); }, 620), x, 2.6, z + 0.066);
  const board = mesh(box(2.2, 0.42, 0.04, 0.015, 3), C.white, [x, 2.6, z + 0.045]);
  // closed on one side, open on the other
  const sw2 = 0.92, sh2 = 0.36, side = (word, bg, ink) => sheet(sw2 - 0.05, sh2 - 0.05, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 2, 1); text(g, word, (sw2 - 0.05) / 2, 0.225, 0.2, { weight: 820, color: ink, track: -0.02 }); }, 640);
  const flip = live(mesh(box(sw2, sh2, 0.03, 0.012, 3), C.white), at(side('SARADO', '#f6f5f3', INK), 0, 0, 0.0165), at(side('BUKAS', RED, '#ffffff'), 0, 0, -0.0165, Math.PI));
  const strings = [-0.36, 0.36].map((d) => bar([x + d, wy - 0.06, z + 0.36], [x + d, 0.72, z + 0.36], 0.005, C.ink, 6));
  const g = group(room(LEFT), facade, planks, ledge, bars, shelves, goods, hung, awning, drops, board, name, flip, strings);
  return {
    g,
    play(t, k) {
      const open = spring(k + 0.05, 1.25, 0.52), a = mix(1.5, 0.42, open); // it swings up from flat against the bars
      awning.position.set(x, ay, az); awning.rotation.x = a;
      drops.position.set(x, ay - Math.sin(a) * L, az + Math.cos(a) * L); drops.rotation.x = 0.1 * Math.sin(t * 2.2) * Math.exp(-Math.max(0, k)) + (1 - open) * 0.25;
      flip.position.set(x, 0.55, z + 0.36); flip.rotation.set(0.03 * Math.sin(t * 2.6), Math.PI * spring(k - 0.3, 1.5, 0.45), 0);
      hung.forEach((q, i) => { q.rotation.z = 0.03 * Math.sin(t * 1.6 + i) + (k > 0 ? 0.1 * Math.exp(-k * 1.6) * Math.sin(k * 8 + i) : 0); });
    },
  };
}
