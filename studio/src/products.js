/** Six things a wholesaler sells, shot the same way for the point of sale demo: one camera, one soft sun, white floor. */
import { at, barcode, box, cyl, group, inkStar, label, lathe, M, mesh, print, RED, rng, soft, sweep, THREE } from './kit.js';
import { openSack, sack } from './scenes.js';

const INK = '#29292c', GREY = '#a9a9ae';

function studio(scene, things, { eye = [0, 3.3, 9.2], target = [0, 0.74, 0], fov = 14.6 } = {}) {
  const sun = new THREE.RectAreaLight('#fff9f2', 40, 1.9, 1.9);
  sun.isCircular = true;
  sun.position.set(-4.6, 6.2, 4.4);
  sun.lookAt(new THREE.Vector3(0.1, 0.4, 0));
  sun.visibleToCameraRays = false;
  scene.add(sun, sweep({ depth: 5, radius: 2, color: '#f6f6f6' }), things);
  return { eye, target, focus: [0, 0.8, 0.5], fov, fStop: 8, env: 0.66, exposure: 1.13 };
}

/** A label that wraps a turned body from angle a to b. */
function wrap(r, h, y, map, a = -1.5, b = 1.5) {
  const g = new THREE.CylinderGeometry(r, r, h, 96, 1, true, a, b - a);
  return mesh(g, label(map, { roughness: 0.5, clearcoat: 0.4, side: THREE.DoubleSide }), [0, y, 0]);
}

function rice({ scene }) {
  return studio(scene, at(openSack(null), 0, 0, 0, 0.12), { target: [0, 0.86, 0], fov: 15.6 });
}

function eggs({ scene }) {
  const step = 0.44, nx = 6, nz = 5, W = nx * step, D = nz * step;
  const tray = new THREE.PlaneGeometry(W + 0.16, D + 0.16, 220, 190).rotateX(-Math.PI / 2), p = tray.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const edge = Math.max(Math.abs(x) - W / 2, Math.abs(z) - D / 2);
    const cup = Math.cos(((x + W / 2) / step) * Math.PI * 2) * Math.cos(((z + D / 2) / step) * Math.PI * 2);
    p.setY(i, edge > 0 ? 0.2 - Math.max(0, edge - 0.05) * 2.4 : 0.17 + 0.085 * cup * Math.min(1, -edge / 0.05));
  }
  tray.computeVertexNormals();
  const shell = lathe(Array.from({ length: 41 }, (_, i) => {
    const t = (i / 40) * Math.PI, y = -Math.cos(t);
    return [Math.max(0, Math.sin(t) * 0.195 * (1 - 0.13 * y)), y * 0.255];
  }), 64);
  const white = new THREE.MeshPhysicalMaterial({ color: '#f4f2ee', roughness: 0.5 });
  const r = rng(5), all = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    all.push(mesh(shell, i === 4 && j === 3 ? M.red : white, [(i + 0.5) * step - W / 2, 0.36 + r() * 0.012, (j + 0.5) * step - D / 2], [(r() - 0.5) * 0.16, r() * 6, (r() - 0.5) * 0.16]));
  }
  const pulp = new THREE.MeshPhysicalMaterial({ color: '#d3d3d4', roughness: 0.95, side: THREE.DoubleSide });
  const one = group(mesh(tray, pulp), all);
  one.scale.setScalar(0.65);
  return studio(scene, at(one, 0, 0, 0, 0.42), { target: [0, 0.16, 0], eye: [0, 4.6, 8.6], fov: 14.6 });
}

function oil({ scene }) {
  const prof = soft([[0, 0], [0.42, 0, 0.1], [0.45, 0.3, 0.1], [0.45, 1.02, 0.2], [0.17, 1.44, 0.14], [0.165, 1.62, 0.02]], 0.05, 10);
  const inner = soft([[0, 0.03], [0.395, 0.03, 0.09], [0.425, 0.3, 0.1], [0.425, 1.0, 0.2], [0.2, 1.33, 0.02], [0, 1.33]], 0.05, 10);
  const clear = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, transmission: 1, ior: 1.3, thickness: 1 });
  const liquid = new THREE.MeshPhysicalMaterial({ color: '#f3e7c6', roughness: 0.05, transmission: 0.82, ior: 1.34, thickness: 1 });
  const art = print(2, 1, (g) => {
    g.fillStyle = '#fdfdfc'; g.fillRect(0, 0, 2, 1); g.textAlign = 'center';
    inkStar(g, 1, 0.24, 0.24);
    g.fillStyle = INK; g.font = '800 0.2px Mona'; g.letterSpacing = '-0.006px'; g.fillText('MANTIKA', 1, 0.6);
    g.font = '600 0.1px Mona'; g.letterSpacing = '0px'; g.fillStyle = '#6c6c72'; g.fillText('1 L', 1, 0.78);
    g.fillStyle = RED; g.fillRect(0, 0.93, 2, 0.07);
  }, 900);
  const cap = group(mesh(lathe(soft([[0, 0], [0.2, 0, 0.01], [0.19, 0.27, 0.04], [0, 0.27]], 0.03, 6), 96), M.gloss));
  return studio(scene, group(
    mesh(lathe(prof, 160), clear), mesh(lathe(inner, 160), liquid), wrap(0.4545, 0.58, 0.64, art),
    at(cap, 0, 1.56, 0),
  ), { target: [0, 0.88, 0], fov: 14.2 });
}

export function can(art, seg = 160) {
  const r = 0.52, h = 1.14;
  const metal = new THREE.MeshPhysicalMaterial({ color: '#e4e5e8', roughness: 0.3, metalness: 1 });
  const top = lathe(soft([[0, h - 0.05], [r * 0.62, h - 0.05, 0.02], [r * 0.7, h - 0.075, 0.02], [r - 0.045, h - 0.06, 0.02], [r - 0.03, h + 0.03, 0.01], [r + 0.022, h + 0.03, 0.02], [r + 0.022, h - 0.03, 0.02], [r - 0.006, h - 0.045, 0.01], [r - 0.006, 0.045, 0.01], [r + 0.022, 0.03, 0.02], [r + 0.022, 0, 0.01], [0, 0]].reverse(), 0.02, 6), seg);
  return group(mesh(top, metal), wrap(r, h - 0.13, h / 2, art, -Math.PI, Math.PI));
}
function sardines({ scene }) {
  const art = print(3.27, 1.01, (g) => {
    g.fillStyle = RED; g.fillRect(0, 0, 4, 2); g.textAlign = 'center';
    for (const x of [0.82, 2.45]) {
      inkStar(g, x, 0.27, 0.27, '#ffffff');
      g.fillStyle = '#ffffff'; g.font = '800 0.155px Mona'; g.letterSpacing = '-0.004px'; g.fillText('SARDINAS', x, 0.61);
      g.font = '600 0.075px Mona'; g.letterSpacing = '0px'; g.fillText('155 g', x, 0.74);
    }
    g.fillStyle = '#ffffff'; g.fillRect(0, 0.88, 4, 0.02);
    g.fillRect(1.47, 0.3, 0.34, 0.3); barcode(g, 1.5, 0.33, 0.28, 0.22, 91);
  }, 700);
  const front = can(art), back = can(art);
  return studio(scene, group(at(front, -0.3, 0, 0.35, -0.18 + Math.PI / 2), at(back, 0.56, 0, -0.5, 0.35 + Math.PI / 2)), { target: [0.06, 0.58, 0], fov: 13.4 });
}

function coffee({ scene }) {
  const art = print(1.3, 1.62, (g) => {
    g.fillStyle = '#f3f3f1'; g.fillRect(0, 0, 9, 9);
    g.fillStyle = RED; g.fillRect(0, 0, 9, 0.5);
    inkStar(g, 0.65, 0.27, 0.24, '#ffffff');
    g.textAlign = 'center'; g.fillStyle = INK; g.font = '820 0.34px Mona'; g.letterSpacing = '-0.012px'; g.fillText('KAPE', 0.65, 0.92);
    g.font = '600 0.105px Mona'; g.letterSpacing = '0px'; g.fillStyle = '#6c6c72'; g.fillText('30 sachets', 0.65, 1.1);
    g.fillStyle = '#d9d9da'; g.fillRect(0.22, 1.24, 0.86, 0.012);
  }, 700);
  const turn = (g) => {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i));
    return g;
  };
  const pack = turn(sack(1.62, 1.3, 0.56, 21)).rotateY(Math.PI / 2).rotateX(Math.PI / 2);
  const stand = group(mesh(pack, label(art, { roughness: 0.42, clearcoat: 0.35 })));
  stand.position.set(-0.2, 0.8, -0.1);
  stand.rotation.set(-0.08, 0.2, 0);
  const strip = print(0.24, 1, (g) => {
    g.fillStyle = '#fafaf9'; g.fillRect(0, 0, 1, 1); g.fillStyle = RED; g.fillRect(0, 0, 1, 0.2); inkStar(g, 0.12, 0.5, 0.13, RED);
    g.fillStyle = GREY; g.fillRect(0.06, 0.72, 0.12, 0.012); g.fillRect(0.06, 0.76, 0.08, 0.012);
  }, 900);
  const thin = turn(sack(1, 0.24, 0.1, 5));
  const stick = (x, z, ry) => mesh(thin, label(strip, { roughness: 0.42, clearcoat: 0.35 }), [x, 0.055, z], [0, ry, 0]);
  return studio(scene, group(stand, stick(0.42, 0.74, 0.5), stick(0.66, 0.42, 0.95)), { target: [0.06, 0.74, 0], fov: 13.8 });
}

function soap({ scene }) {
  const L = 2.05, W = 0.62, H = 0.5;
  const bar = new THREE.MeshPhysicalMaterial({ color: '#f1f2f3', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const cut = (L - 0.06) / 4;
  const pieces = Array.from({ length: 4 }, (_, i) => mesh(box(cut + 0.012, H, W, 0.07, 8), bar, [-L / 2 + 0.03 + cut * (i + 0.5), H / 2, 0]));
  const core = mesh(box(L - 0.1, H - 0.14, W - 0.06, 0.03, 4), bar, [0, (H - 0.14) / 2, 0]);
  const art = print(1.06, 0.66, (g) => {
    g.fillStyle = RED; g.fillRect(0, 0, 9, 9); g.textAlign = 'center';
    inkStar(g, 0.2, 0.33, 0.2, '#ffffff'); g.fillStyle = '#ffffff'; g.font = '820 0.185px Mona'; g.letterSpacing = '-0.005px'; g.fillText('SABON', 0.65, 0.395);
  }, 900);
  const sleeve = group(
    mesh(box(1.06, H + 0.03, W + 0.03, 0.075, 8), M.red, [0, H / 2 + 0.002, 0]),
    mesh(new THREE.PlaneGeometry(0.98, 0.52), label(art, { roughness: 0.4, clearcoat: 0.55 }), [0, H + 0.0215, 0], [-Math.PI / 2, 0, 0]),
  );
  const one = group(pieces, core, at(sleeve, 0.36, 0, 0));
  const two = group(pieces.map((m) => m.clone()), core.clone());
  return studio(scene, group(at(one, -0.02, 0, 0.32, 0.36), at(two, 0.1, 0, -0.62, 0.36)), { target: [0, 0.2, 0], eye: [0, 5.2, 8.2], fov: 14 });
}

export const products = { p_rice: rice, p_eggs: eggs, p_oil: oil, p_sardines: sardines, p_coffee: coffee, p_soap: soap };
