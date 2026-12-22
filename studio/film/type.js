/** Words on the wall. Every line rises out of its own baseline and leaves upward, like the headlines on the website. */
import { inkMaterial, THREE } from './engine.js';
import { clamp, into, outExpo, ramp } from './ease.js';

export const INK = '#0c0c0e', GREY = '#7d7d85', RED = '#e6111a', LIGHT = '#ffffff';
const probe = document.createElement('canvas').getContext('2d');
const face = (size, weight, track) => { probe.font = `${weight} ${size}px Mona`; probe.letterSpacing = `${size * track}px`; };
/** Writes text from (x, y) and returns where it ends. Mona has no peso sign, so it is drawn: a P with two bars through its bowl. */
function write(g, text, x, y, size, weight) {
  text.split('₱').forEach((part, i) => {
    if (i) {
      const p = g.measureText('P').width, bar = size * (0.034 + (weight - 480) * 0.00009), over = size * 0.075;
      g.fillText('P', x + over, y);
      for (const h of [0.572, 0.442]) g.fillRect(x, y - size * h - bar / 2, p + over * 1.75, bar);
      x += p + over * 2;
    }
    g.fillText(part, x, y);
    x += g.measureText(part).width;
  });
  return x;
}
export function widthOf(text, size, weight = 680, track = -0.045) { face(100, weight, track); return (write(probe, text, 0, -400, 100, weight) * size) / 100; }

/** One line of type. Its origin is the left end of the baseline. `size` is the font size in world units, `px` the pixels a unit covers on screen. */
export function line(text, { size, color = INK, weight = 680, track = -0.045, px = 220, shine = 0 } = {}) {
  const w = widthOf(text, size, weight, track) + size * 0.12, up = size * 0.98, down = size * 0.3, k = Math.min(px * 1.25, 3800 / w);
  const c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round((up + down) * k);
  const g = c.getContext('2d');
  g.scale(k, k); g.fillStyle = '#fff'; g.font = `${weight} ${size}px Mona`; g.letterSpacing = `${size * track}px`; write(g, text, size * 0.03, up, size, weight);
  return printed(c, w, up + down, color, [w / 2 - size * 0.03, (up - down) / 2], shine);
}
function printed(canvas, w, h, color, [x, y], shine) {
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 16;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(x, y, 0), inkMaterial(map, color, shine));
  m.layers.set(1); m.renderOrder = 3; m.userData.w = w;
  return m;
}
/** A drawing (the logo) as ink. Its origin is the bottom left corner. */
export async function drawing(url, h, color, px = 220) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const w = (h * img.width) / img.height, c = document.createElement('canvas');
  c.width = Math.round(w * px * 1.5); c.height = Math.round(h * px * 1.5);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return printed(c, w, h, color, [w / 2, h / 2]);
}

/** A stack of lines: [[text, { size, color, gap }]...]. `play(t, start, end)`: each line starts at `start`, or at its own `at`. */
export function block(lines, { x = 0, y = 0, z = 0, size = 0.7, lead = 1.04, px = 220 } = {}) {
  const g = new THREE.Group(), items = [];
  let base = y;
  lines.forEach(([text, o = {}], i) => {
    const s = o.size ?? size;
    if (i) base -= (o.lead ?? lead) * s + (o.gap ?? 0);
    const m = text.isMesh ? text : line(text, { px, ...o, size: s });
    m.position.set(x + (o.x ?? 0), base, z);
    g.add(m); items.push([m, o]);
  });
  g.userData = { bottom: base };
  return {
    g, bottom: base,
    play(t, start, end = 1e9) {
      items.forEach(([m, o], i) => {
        const a = (o.at ?? start) + (o.stagger ?? i * 0.075), e = end + i * 0.035;
        const rise = t < a ? -1 : t < e ? outExpo(ramp(t, a, a + 1.05)) - 1 : into(ramp(t, e, e + 0.42), 2.4);
        m.material.uniforms.uRise.value = rise;
        m.visible = rise > -0.999 && rise < 0.999;
      });
    },
    fade(k) { for (const [m] of items) m.material.uniforms.uFade.value = clamp(k); },
  };
}
