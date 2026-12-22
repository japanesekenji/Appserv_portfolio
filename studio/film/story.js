/** The film: one ₱28.00 sale on one strip of paper that never stops. Everything here is a function of time. */
import { facetStar } from '../src/kit.js';
import { bake, shared, THREE } from './engine.js';
import { clamp, drop, go, inOut, into, mix, out, outExpo, ramp, smooth, spring } from './ease.js';
import { fly, pose, shoot } from './camera.js';
import { createFinale, createWhip } from './finale.js';
import { live, V } from './parts.js';
import { books, counter, shelf } from './rooms.js';
import { assets, buying, making, payroll, projects, selling } from './rooms2.js';
import { at, BASE, C, group, LANE, mesh, PITCH, ROOM, stage, WALL } from './set.js';
import { createShutters } from './shutters.js';
import { createStrip, ENTRY, Path } from './strip.js';
import { b, BEAT, T } from './timeline.js';
import { block, GREY, INK, LIGHT, widthOf } from './type.js';

const TOP = BASE + PITCH.y * 3, Y1 = BASE + ROOM.t, X = [-PITCH.x, 0, PITCH.x], MOUTH = 0.93;
const LANES = [X[0] + LANE.x, X[1] - LANE.x, X[2] - LANE.x];
const col = (r, g, bl) => new THREE.Color(r, g, bl);

/** A smooth curve through [time, value] points that never overshoots them. */
function through(points) {
  const n = points.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? 0 : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (t) => {
    if (t <= points[0][0]) return points[0][1];
    let i = 0;
    while (i < n - 2 && t > points[i + 1][0]) i++;
    const [a, p] = points[i], [c, q] = points[i + 1], h = c - a, x = (t - a) / h;
    if (x >= 1) return q + m[i + 1] * (t - c);
    const y = 1 - x;
    return p * y * y * (1 + 2 * x) + q * x * x * (3 - 2 * x) + h * x * y * (m[i] * y - m[i + 1] * x);
  };
}

export async function createStory({ format, aspect }) {
  const tall = format === 'tall', GAP = tall ? 2.3 : 0.55, px = tall ? 235 : 205;
  const scene = new THREE.Scene(), set = group(stage());
  const rooms = [counter(), shelf(), books(), payroll(), making(), buying(), assets(), projects(), selling()];
  const cell = [[0, 0], [0, 1], [0, 2], [1, 2], [1, 1], [1, 0], [2, 0], [2, 1], [2, 2]];
  rooms.forEach((r, i) => { r.g.userData.live = true; set.add(at(r.g, X[cell[i][0]], Y1 + cell[i][1] * PITCH.y, 0)); });
  scene.add(bake(set));
  const strip = createStrip({ longest: 66 }), shutters = await createShutters(), whip = createWhip(), finale = await createFinale({ tall });
  scene.add(strip.mesh, shutters.mesh, whip.mesh);

  /* ---- the paper's way ---- */

  const step = (o) => new Path({ p: V(0, 0, 0), t: V(0, 1, 0), w: V(0, 0, 1) }, [o]).end.p;
  const half = step({ len: 1, bend: -Math.PI }), quarter = step({ len: 1, bend: -HALF_TURN }), arch = (LANES[1] - LANES[0]) / Math.abs(half.x), q = 1.32, run = LANES[2] - LANES[1] - 2 * Math.abs(quarter.x) * q, tw = 1.02;
  const start = Y1 + MOUTH, up = TOP + 0.12 - start, down = PITCH.y * 3 + 0.24;
  const route = (gap) => new Path({ p: V(LANES[0], start, LANE.z), t: V(0, 1, 0), w: V(1, 0, 0) }, [
    { len: up + gap, plain: true }, { len: tw, twist: -HALF_TURN }, { len: arch, bend: -Math.PI }, { len: tw, twist: HALF_TURN },
    { len: down, plain: true }, { len: tw, twist: -HALF_TURN }, { len: q, bend: HALF_TURN }, { len: run, plain: true }, { len: q, bend: HALF_TURN }, { len: tw, twist: HALF_TURN },
    { len: down + 9, plain: true },
  ]);
  const closed = route(0), in2 = up + tw * 2 + arch + 0.12, out2 = in2 + PITCH.y * 3, in3 = out2 + 0.24 + tw * 2 + q * 2 + run, out3 = in3 + PITCH.y * 3;
  const floor = (r, t) => Y1 + r * PITCH.y + (r > 0 ? fall(t, T.shut[0]) : 0) + (r > 1 ? fall(t, T.shut[1]) : 0);
  const fall = (t, land) => (t < land - 0.6 ? GAP : Math.min(GAP, drop(t, land, GAP, { g: GAP * 9, bounce: 0.12, times: 2 })));
  // how much paper is out of the printer
  const line = (t) => { const x = ramp(t, ...T.print) * T.steps, i = Math.floor(x); return (i + out(clamp((x - i) * 2.4), 3)) / T.steps; };
  const rest = 3.92 + PITCH.y * 2 - MOUTH;
  const later = through([[b(38.6), rest], [T.burst, rest + 1.1], [T.wake[0], in2], [T.wake[1], in2 + PITCH.y], [T.wake[2], in2 + PITCH.y * 2], [b(47.5), out2], [T.wake[3], in3], [T.wake[4], in3 + PITCH.y], [T.wake[5], in3 + PITCH.y * 2], [T.leave, out3], [b(56.6), out3 + 3.6], [b(60), out3 + 6], [b(84), out3 + 14]]);
  const head = (t) => {
    if (t < T.lift1[0]) return 0.03 + 2.03 * line(t);
    if (t < T.lift2[0]) return mix(2.06, floor(1, t) + 3.5 - start, go(t, ...T.lift1, inOut));
    if (t < b(38.6)) return mix(floor(1, t) + 3.5 - start, floor(2, t) + 3.92 - start, go(t, ...T.lift2, inOut));
    return later(t) + (floor(2, t) - (Y1 + PITCH.y * 2)) * (t < T.burst ? 1 : 0);
  };

  /* ---- words ---- */

  const wall = WALL + 0.012, wx = X[0] - 2.2 - 4.78, tx = X[0] - 2.12, sub = { size: tall ? 0.2 : 0.265, weight: 500, track: -0.022, color: INK, gap: tall ? 0.12 : 0.2 };
  const H = tall ? 0.52 : 0.7;
  const say = (r, lines) => { const g = block(lines, { x: tall ? tx : wx, y: 0, z: wall, size: H, lead: 0.99, px }); g.r = r; scene.add(g.g); return g; };
  const words = [
    [say(0, [['One can'], ['of sardines.'], ['₱28.00', { color: GREY, at: T.price }]]), T.title1, b(9)],
    [say(1, [['The shelf'], ['knows.'], ['720 cans are now 719.', { ...sub, at: T.sub2 }]]), T.title2, b(23.2)],
    [say(2, [['The books'], ['know.'], ['Debit 28.00. Credit 28.00.', { ...sub, at: T.sub3 }]]), T.title3, b(30.4)],
    [say(2, [['The BIR form'], ['knows.'], ['₱3.00 more output tax.', { ...sub, at: b(32) }]]), T.title4, b(36.5)],
  ];
  // the nine names, in the order the paper meets them
  const names = ['Point of sale', 'Stock', 'Accounting', 'HR and payroll', 'Manufacturing', 'Buying', 'Assets', 'Projects', 'Selling and CRM'], when = [...T.names, ...T.wake];
  const listX = -15.4, nameSize = tall ? 0.56 : 0.98, cap = 0.715, pitch = (TOP - BASE - cap * nameSize) / 8;
  const list = names.map((n, i) => {
    const l = block([[n]], { x: tall ? X[cell[i][0]] - 2.2 : listX, y: tall ? 16 + cell[i][1] * 0.86 : TOP - cap * nameSize - i * pitch, z: wall, size: nameSize, px: tall ? 90 : 84 });
    scene.add(l.g);
    return l;
  });
  const pointer = live(mesh(facetStar(0.66, 0.24), C.gloss)); scene.add(bake(pointer));
  const fit = (s, w) => w / widthOf(s, 1, 680, -0.045);
  // in the vertical film the paper climbs out of the third column, so these stay to the left of it
  const big = tall ? fit('of records.', 8.7) : 1.5, late = tall ? fit('in the books.', 8.2) : 1.32;
  const five = block([['Nine apps.'], ['One set', { color: GREY, at: T.title5b }], ['of records.', { color: GREY, at: T.title5b + 0.08 }]], { x: tall ? -6.6 : listX, y: tall ? 16.15 + 2 * big : TOP - cap * big, z: wall, size: big, lead: 1, px: 84 });
  const six = block([['Close up'], ['for the day.'], ['It is already', { color: LIGHT, shine: 0.95, at: T.title6b }], ['in the books.', { color: LIGHT, shine: 0.95, at: T.title6b + 0.08 }]], { x: tall ? -6.6 : listX, y: tall ? 16.15 + 3 * late : TOP - cap * late, z: wall, size: late, lead: 1, px: 84 });
  scene.add(five.g, six.g);

  /* ---- the camera ---- */

  const Y = (r, dy) => Y1 + r * (PITCH.y + GAP) + dy, cx = X[0];
  const moves = tall ? [
    [pose(cx - 0.42, Y(0, 0.82), -0.55, 3.0, { ox: -0.9, oy: 0.95, rot: 1, fov: 24, lens: 0.08 })],
    [pose(cx, Y(0, 2.35), -1, 8.55, { ox: 0.7, oy: -0.3, fov: 24, lens: 0.03 }), b(1.6), b(5.4)],
    [pose(LANES[0] - 0.18, Y(0, 1.25), LANE.z, 3.1, { ox: -0.6, oy: 0.4, rot: 0.7, fov: 24, lens: 0.045 }), b(8), b(10.2)],
    [pose(LANES[0] - 0.08, Y(0, 2.05), LANE.z, 3.3, { ox: -0.45, oy: 0, rot: 0.7, fov: 24, lens: 0.04 }), b(10), b(14)],
    [pose(cx, Y(1, 2.35), -1, 8.55, { ox: 0.8, oy: 0.3, fov: 24, lens: 0.03 }), b(13.9), b(17)],
    [pose(cx, Y(1, 2.2), -1, 8.1, { ox: -0.6, oy: 0.2, fov: 24, lens: 0.03 }), b(17), b(23)],
    [pose(cx, Y(2, 2.35), -1, 8.55, { ox: 0.7, oy: 0.3, fov: 24, lens: 0.03 }), b(22.6), b(25.2)],
    [pose(cx, Y(2, 2.2), -0.8, 8.1, { ox: -0.4, oy: 0.1, fov: 24, lens: 0.025 }), b(26), b(33)],
    [pose(cx - 0.5, Y(2, 2.16), -0.62, 5.5, { ox: -0.4, oy: 0.1, rot: 0.25, fov: 24, lens: 0.02 }), b(33), b(35)],
    [pose(0, 10.1, 0, 26, { ox: 0, oy: 0, fov: 21, lens: 0 }), b(37.2), b(43.6), inOut],
    [pose(0, 10.1, 0, 25, { ox: 0, oy: 0, fov: 21, lens: 0 }), b(52), b(60)],
    [pose(0.25, 9.7, -1.2, 9.4, { ox: -0.8, oy: 0.6, rot: 0.3, fov: 23, lens: 0.04 }), ...T.look, inOut],
    [pose(4.3, 5.3, -1.2, 9.2, { ox: 1.1, oy: -0.2, rot: 0.3, fov: 23, lens: 0.04 }), ...T.glide],
    [pose(0, 10.1, 0, 25.4, { ox: 0, oy: 0, fov: 21, lens: 0 }), ...T.back, inOut],
    [pose(-2.75, 7.65, 0, 9.6, { fov: 21, lens: 0 }), ...T.dive, inOut],
  ] : [
    [pose(cx - 0.36, Y(0, 0.68), -0.55, 1.95, { ox: -0.9, oy: 0.62, rot: 1, fov: 24, lens: 0.08 })],
    [pose(cx - 2.16, Y(0, 1.42), -1, 5.35, { ox: 1.5, oy: 0.1, fov: 24, lens: 0.03 }), b(1.6), b(5.4)],
    [pose(LANES[0] - 0.42, Y(0, 1.16), LANE.z, 2.05, { ox: -0.7, oy: 0.36, rot: 0.75, fov: 24, lens: 0.045 }), b(8), b(10.2)],
    [pose(LANES[0] - 0.3, Y(0, 2.02), LANE.z, 2.3, { ox: -0.5, oy: 0, rot: 0.75, fov: 24, lens: 0.04 }), b(10), b(14)],
    [pose(cx - 2.16, Y(1, 1.42), -1, 5.35, { ox: 1.7, oy: 0.4, fov: 24, lens: 0.03 }), b(13.9), b(17)],
    [pose(cx - 2.05, Y(1, 1.42), -1, 5.05, { ox: 0.2, oy: 0.2, fov: 24, lens: 0.03 }), b(17), b(23)],
    [pose(cx - 2.16, Y(2, 1.42), -1, 5.35, { ox: 1.7, oy: 0.4, fov: 24, lens: 0.03 }), b(22.6), b(25.2)],
    [pose(cx - 2.02, Y(2, 1.42), -0.8, 5.0, { ox: 0.4, oy: 0.1, fov: 24, lens: 0.025 }), b(26), b(33)],
    [pose(cx - 0.42, Y(2, 0.94), -0.62, 1.86, { ox: -0.45, oy: 0.12, rot: 0.6, fov: 24, lens: 0.03 }), b(33), b(35)],
    [pose(-4.4, 7.8, 0, 15.7, { ox: 0, oy: 0, fov: 21, lens: 0 }), b(37.2), b(43.6), inOut],
    [pose(-4.4, 7.72, 0, 15.2, { ox: 1.0, oy: 0, fov: 21, lens: 0 }), b(52), b(60)],
    [pose(2.0, 10.5, -1.2, 5.9, { ox: -1.5, oy: 0.7, rot: 0.4, fov: 23, lens: 0.045 }), ...T.look, inOut],
    [pose(2.25, 4.15, -1.2, 5.7, { ox: 1.7, oy: -0.1, rot: 0.4, fov: 23, lens: 0.045 }), ...T.glide],
    [pose(-4.4, 7.8, 0, 15.6, { ox: 0, oy: 0, fov: 21, lens: 0 }), ...T.back, inOut],
    [pose(-0.35, 8.0, 0, 6.8, { fov: 21, lens: 0 }), ...T.dive, inOut],
  ];
  const end = tall ? { from: pose(-0.42, 1.1, 0.43, 0.5, { fov: 22 }), to: pose(0, 3.45, 0, 9.0, { ox: 0.2, oy: 0.1, fov: 22, lens: 0.012 }) } : { from: pose(-0.62, 0.9, 0.43, 0.3, { fov: 22 }), to: pose(-2.12, 2.06, 0, 5.72, { ox: 0.7, oy: 0.1, fov: 22, lens: 0.012 }) };
  if (tall) { finale.place([[-2.36, 6.36], [-2.36, 7.2], [-2.36, 3.7]]); } else { finale.place([[-7.3, 3.48], [-7.3, 4.42], [-7.3, 0.84]]); }

  /* ---- the light ---- */

  function light(t) {
    const u = ramp(t, ...T.sunset), v = u * u * (3 - 2 * u), az = mix(-0.47, 1.0, v), el = mix(0.435, 0.12, v) + 0.2 * Math.sin(Math.PI * v);
    const day = col(0.5, 0.485, 0.46), gold = col(0.8, 0.52, 0.27), warm = smooth(ramp(u, 0.5, 0.84)), gone = 1 - smooth(ramp(u, 0.82, 1)), night = smooth(ramp(u, 0.55, 1));
    const lift = mix(1, 0.37, night), cool = (c) => col(c.r * lift * mix(1, 0.94, night), c.g * lift * mix(1, 0.975, night), c.b * lift * mix(1, 1.07, night));
    const edge = mix(-13, 6, inOut(ramp(t, ...T.open))) + 40 * ramp(t, T.open[1] - 0.2, T.open[1] + 1.2);
    return {
      sun: { at: V(0, 7, 0), dir: V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), far: 90, size: 0.55, color: day.clone().lerp(gold, warm).multiplyScalar(gone), bounce: 1.9, gobo: { cell: 1.15, thin: 0.12, thick: 0.34, every: 4, roll: 0.16, far: 16, slide: 0.4 + t * 0.1, to: edge } },
      sky: { low: cool(col(0.42, 0.415, 0.415)), high: cool(col(0.7, 0.71, 0.73)) }, fill: cool(col(0.27, 0.27, 0.275)), env: mix(1, 0.42, night),
    };
  }
  const lamp = shutters.W * shutters.H * 0.72 / Math.PI;

  /* ---- one moment ---- */

  function main(t) {
    // rooms: a column with gaps, closed up, then six more slide in and dock
    for (let r = 1; r < 3; r++) rooms[r].g.position.y = floor(r, t);
    for (let i = 3; i < 9; i++) {
      const [c, r] = cell[i], n = (c - 1) * 3 + r, land = T.dock[n], k = t - land, far = tall ? 15 : 25;
      const x = k < 0 ? far * (1 - into(ramp(t, land - 0.95, land), 1.7)) : 0.05 * Math.exp(-k * 14) * Math.abs(Math.sin(k * 26));
      rooms[i].g.position.x = X[c] + x; rooms[i].g.visible = k > -0.95;
    }

    // the can, its price, its paper
    const k = t - T.land, can = rooms[0].hero, settle = Math.exp(-Math.max(0, k) * 3.4);
    can.position.set(-0.5 + 0.0, drop(t, T.land, 3.3, { g: 26, bounce: 0.2, times: 3 }), -0.55);
    can.rotation.set(k > 0 ? 0.075 * settle * Math.sin(k * 21) : 0.12 * clamp(-k * 3), mix(-3.4, 0.14, k < 0 ? 0.3 - 0.3 * clamp(-k / 0.6) : 0.3 + 0.7 * out(ramp(k, 0, 1.9), 3)), k > 0 ? 0.075 * settle * Math.cos(k * 21) : 0.1 * clamp(-k * 3));
    can.visible = k > -0.55;
    rooms[0].play(t, 0, { land: T.land, coins: T.coins });
    const s = ramp(t, ...T.scan), sweep = inOut(s), lx = X[0] - 0.5 + mix(-0.72, 0.72, sweep);
    shared.uLaser.value.set(1, 0, 0, lx); shared.uLaserK.value = s > 0 && s < 1 ? Math.min(1, s * 12, (1 - s) * 12) : 0;
    shared.uLaserB.value[0].set(X[0] - 1.2, Y1 - 0.02, -1.25); shared.uLaserB.value[1].set(X[0] + 0.2, Y1 + 1.4, 0.05);

    rooms[1].play(t, t - T.sold);
    rooms[2].play(t, t - T.weights[0], { f: t - T.form, n: t - T.roll });
    for (let i = 3; i < 9; i++) if (rooms[i].g.visible) rooms[i].play(t, t - T.wake[i - 3], { again: T.again, extra: T.extra });
    strip.ink(0, ramp(t, ...T.stockInk)); strip.ink(1, ramp(t, ...T.ledgerInk)); strip.ink(2, ramp(t, T.form, T.form + 0.9));
    const gap = floor(2, t) - (Y1 + PITCH.y * 2), h = head(t);
    strip.lay(gap > 0 ? route(gap) : closed, h, {
      curl: 0.05 + 0.09 * smooth(ramp(t, T.burst, T.wake[0])),
      sway: (p, u) => { // it only moves where nothing holds it
        const free = Math.max(bell(p, up + gap + tw + arch / 2, 3.1), bell(p, (out2 + in3) / 2, 3.4), smooth(ramp(p, out3 + 0.2, out3 + 2)));
        return 0.07 * free * Math.sin(p * 1.5 - t * 3.1) + 0.004 * Math.sin(p * 2.3 + t * 1.3);
      },
    });

    // words
    for (const [w, a, z] of words) { w.g.position.y = floor(w.r, t) + (tall ? ROOM.h + 0.2 + (w.r ? 1.36 : 1.62) : 2.02); w.play(t, a, z); w.g.visible = t > a - 0.1 && t < z + 0.7; }
    list.forEach((l, i) => { l.play(t, when[i], b(55.6) + i * 0.028); l.g.visible = t > when[i] - 0.1 && t < b(57.5); });
    const active = when.filter((w) => t >= w - 0.12).length - 1, hop = active < 1 ? 0 : active - 1 + inOut(ramp(t, when[active] - 0.12, when[active] + 0.14)), away = into(ramp(t, b(55.2), b(56)), 2);
    pointer.visible = !tall && t > when[0] - 0.2 && away < 1;
    pointer.position.set(listX - 0.72, TOP - cap * nameSize * 0.5 - hop * pitch, WALL + 0.28); pointer.rotation.y = hop * Math.PI + 0.25 * Math.sin(t * 1.4); pointer.scale.setScalar(outExpo(ramp(t, when[0], when[0] + 0.5)) * (1 - away) + 1e-4);
    five.play(t, T.title5, b(66)); six.play(t, T.title6, b(90)); five.g.visible = t > T.title5 - 0.1 && t < b(66); six.g.visible = t > T.title6 - 0.1;

    // closing time
    const lit = (n) => { const a = T.on + n * 0.075, z = ramp(t, a, a + 0.09), f = t < a ? 0 : t < a + 0.14 ? 0.55 * z : 0.55 + 0.45 * smooth(ramp(t, a + 0.14, a + 0.5)); return f; };
    if (t > T.shutters[0] - 0.1) shutters.play({ down: (n) => { const z = ramp(t, T.shutters[n], T.shutters[n] + T.fall); return z < 1 ? Math.pow(z, 1.35) : 1 - 0.012 * Math.exp(-(t - T.shutters[n] - T.fall) * 20) * Math.abs(Math.sin((t - T.shutters[n] - T.fall) * 50)); }, ribs: 1 - smooth(ramp(t, T.on, T.on + 0.8)) * 0.96, on: lit, grow: ramp(t, T.on + 0.5, T.on + 2.1) });
    else shutters.mesh.visible = false;

    // the camera breathes a little, and feels the can land
    const p = fly(t, moves), calm = 1 - ramp(t, b(37), b(41));
    p.ox += 0.12 * calm * Math.sin(t * 0.5); p.oy += 0.05 * calm * Math.sin(t * 0.37 + 1);
    const jolt = k > 0 ? 0.018 * Math.exp(-k * 9) * Math.sin(k * 55) : 0; p.y += jolt;
    const cam = shoot(p, aspect), L = light(t), dusk = ramp(t, T.on, T.on + 0.6);
    whip.play(ramp(t, ...T.whip), cam, aspect);
    return {
      scene, camera: cam, ...L,
      roi: { c: V(p.x, p.y, -1.6), r: Math.max(3.9, Math.hypot(cam.w, cam.h) * 0.6 + 1.3) },
      exposure: 0.98, near: 1.1,
      glow: dusk > 0 ? ([a, c]) => ({ p: V((a - 0.5) * shutters.W, BASE + c * shutters.H, 0.08), n: V(0, 0, 1), c: [lamp * dusk, lamp * dusk, lamp * dusk * 1.02] }) : null,
    };
  }

  function morning(t) {
    finale.play(t, T);
    const m = out(ramp(t, ...T.reveal), 4), drift = ramp(t, T.reveal[1] - 1, T.end + 1), p = {};
    for (const n of Object.keys(end.to)) p[n] = mix(end.from[n], end.to[n], m);
    p.h -= 0.045 * smooth(drift); p.ox -= 0.5 * drift;
    const cam = shoot(p, aspect);
    finale.corner(p, cam, t, T);
    return {
      scene: finale.scene, camera: cam,
      sun: { at: V(0, 2, 0), dir: V(-0.42, 0.44, 0.8), far: 60, size: 0.62, color: col(0.5, 0.485, 0.46), bounce: 1.7, stain: 0.7, gobo: { cell: 1.15, thin: 0.12, thick: 0.34, every: 4, roll: 0.2, far: 11, slide: 0.9 + (t - T.cut) * 0.13 } },
      sky: { low: col(0.42, 0.415, 0.415), high: col(0.7, 0.71, 0.73) }, fill: col(0.27, 0.27, 0.275),
      roi: { c: V(p.x, p.y, -1), r: Math.max(4, Math.hypot(cam.w, cam.h) * 0.6 + 1.2) }, exposure: 0.98,
    };
  }
  return { stage: (t) => { shared.uLaserK.value = 0; return t < T.cut ? main(t) : morning(t); } };
}
const HALF_TURN = Math.PI / 2;
const bell = (x, mid, half) => { const u = clamp(1 - Math.abs(x - mid) / half); return u * u * (3 - 2 * u); };
