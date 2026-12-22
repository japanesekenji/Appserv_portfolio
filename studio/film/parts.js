/** Small pieces every room uses: prints, moving groups, the can. */
import { barcode, inkStar, label, print, starShape } from '../src/kit.js';
import { can } from '../src/products.js';
import { sack } from '../src/scenes.js';
import { inkMaterial, THREE } from './engine.js';
import { at, C, extrude, group, mesh, RED } from './set.js';

export const INK = '#232326', V = (x, y, z) => new THREE.Vector3(x, y, z);
/** A group that keeps its own transform, because something moves it. */
export const live = (...c) => { const g = c.length ? group(...c) : new THREE.Group(); g.userData.live = true; return g; };

/** A polygon with rounded corners. A third number on a point is its own radius. */
export function rounded(points, r = 0.06) {
  const s = new THREE.Shape(), P = points.map(([x, y]) => new THREE.Vector2(x, y));
  P.forEach((p, i) => {
    const q = points[i][2] ?? r, a = P.at(i - 1).clone().sub(p), b = P[(i + 1) % P.length].clone().sub(p);
    const k = Math.min(q, a.length() * 0.48, b.length() * 0.48);
    a.setLength(k).add(p); b.setLength(k).add(p);
    i ? s.lineTo(a.x, a.y) : s.moveTo(a.x, a.y);
    s.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  s.closePath();
  return s;
}
export const text = (g, s, x, y, size, { weight = 700, color = INK, align = 'center', font = 'Mona', track = -0.012 } = {}) => {
  g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.fillStyle = color; g.letterSpacing = `${size * track}px`; g.fillText(s, x, y);
};
/** A flat print on a thin plane. */
export const sheet = (w, h, draw, density = 420, extra) => mesh(new THREE.PlaneGeometry(w, h), label(print(w, h, draw, density), extra));
/** Ink straight on a surface, clipped to its plane so it can roll like a counter. */
export function inkPlane(w, h, draw, color = INK, density = 520) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * density); c.height = Math.round(h * density);
  const g = c.getContext('2d');
  g.scale(density, density); g.fillStyle = '#fff'; draw(g);
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 16;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), inkMaterial(map, color));
  m.layers.set(1); m.renderOrder = 3;
  return m;
}

/* ---- the can ---- */

const canArt = () => print(3.27, 1.01, (g) => {
  g.fillStyle = RED; g.fillRect(0, 0, 4, 2); g.textAlign = 'center';
  for (const x of [0.82, 2.45]) {
    inkStar(g, x, 0.27, 0.27, '#ffffff');
    text(g, 'SARDINAS', x, 0.61, 0.155, { weight: 800, color: '#ffffff', track: -0.026 });
    text(g, '155 g', x, 0.74, 0.075, { weight: 600, color: '#ffffff', track: 0 });
  }
  g.fillStyle = '#ffffff'; g.fillRect(0, 0.88, 4, 0.02); g.fillRect(1.47, 0.3, 0.34, 0.3); barcode(g, 1.5, 0.33, 0.28, 0.22, 91);
}, 1100);
let art;
/** Full size: 0.54 across the middle, 1.17 tall, label to the front. */
export const tin = (seg = 160) => group(at(can(art ??= canArt(), seg), 0, 0, 0, Math.PI / 2));
/** The same can before it gets its label. */
export const blankTin = (seg = 56) => { const g = tin(seg); g.children[0].remove(g.children[0].children[1]); return g; };
/** A can of radius r and height h on its side, with a red star on the lid that faces the camera. */
export function lyingTin(r, h) {
  const body = tin(72);
  body.scale.set(r / 0.542, h / 1.17, r / 0.542);
  body.rotation.set(Math.PI / 2, 0, 0); body.position.set(0, 0, -h / 2);
  return group(body, mesh(extrude(starShape(r * 1.06), 0.014, 0.004, 2), C.red, [0, 0, h / 2 + 0.004]));
}

/* ---- sachets ---- */

const turned = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i)); return g; };
let packs;
/** A filled sachet, standing, 1.3 wide and 1.62 tall. */
export function sachet(kind) {
  packs ??= [['KAPE', '3 in 1', '#f6f5f3', INK, '#d9d9db'], ['GATAS', '33 g', '#e4e4e6', INK, '#f6f5f3'], ['SABON', '40 g', '#f6f5f3', INK, '#2c2c30']].map(([name, size, bg, ink, band]) => label(print(1.3, 1.62, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 2, 2); g.fillStyle = band; g.fillRect(0, 0, 2, 0.46);
    inkStar(g, 0.65, 0.26, 0.22, band === '#2c2c30' ? '#f6f5f3' : ink);
    text(g, name, 0.65, 0.93, 0.3, { weight: 820, color: ink, track: -0.03 }); text(g, size, 0.65, 1.12, 0.115, { weight: 600, color: '#6c6c72' });
  }, 260), { roughness: 0.4, clearcoat: 0.5 }));
  const g = turned(sack(1.62, 1.3, 0.5, 21 + kind, 26, 20)).rotateY(Math.PI / 2).rotateX(Math.PI / 2);
  return mesh(g, packs[kind % 3]);
}
