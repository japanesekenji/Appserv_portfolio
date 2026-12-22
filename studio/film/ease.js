/** Timing helpers. Everything in the film is a pure function of time, so any moment can be rendered on its own. */
export const BEAT = 0.6; // 100 beats a minute: 18 frames
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
/** 0 before a, 1 after b, straight in between. */
export const ramp = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (x) => x * x * x * (x * (x * 6 - 15) + 10);
export const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const out = (x, p = 3) => 1 - Math.pow(1 - x, p);
export const into = (x, p = 3) => Math.pow(x, p);
export const outExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
export const go = (t, a, b, ease = smooth) => ease(ramp(t, a, b));
/** A spring let go at 0 that comes to rest at 1. f: swings a second, d: 1 stops dead, below 1 rings. */
export function spring(t, f = 2, d = 0.5) {
  if (t <= 0) return 0;
  const w = f * Math.PI * 2;
  if (d >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const q = w * Math.sqrt(1 - d * d);
  return 1 - Math.exp(-d * w * t) * (Math.cos(q * t) + ((d * w) / q) * Math.sin(q * t));
}
/** A fall from height h that lands at time `land`, with smaller and smaller bounces. Returns the height. */
export function drop(t, land, h, { g = 30, bounce = 0.28, times = 3 } = {}) {
  if (t < land) { const k = land - t; return Math.min(h, 0.5 * g * k * k); }
  let at = land, v = Math.sqrt(2 * g * Math.min(h, 1.6)) * bounce;
  for (let i = 0; i < times; i++) {
    const air = (2 * v) / g;
    if (t < at + air) { const k = t - at; return v * k - 0.5 * g * k * k; }
    at += air; v *= bounce;
  }
  return 0;
}
/** Keyframes [[time, value], ...] joined by soft moves. */
export function keys(t, list, ease = smooth) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (t < list[i][0]) return mix(list[i - 1][1], list[i][1], ease(ramp(t, list[i - 1][0], list[i][0])));
  return list.at(-1)[1];
}
