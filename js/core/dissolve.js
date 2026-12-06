// Line-screen dissolve between two flat colours (cream -> dark, columns -> black, ...).
import { PAL } from './nx.js';
import { lineScreen, fbm } from './ink.js';

/**
 * Paint `color` growing from nothing at the top of (0,0,w,h) to solid at the bottom,
 * broken up by noise into streaks and blots. opts: color, pitch, seed, spread (0..1.5), scale, flip
 */
export function dissolve(ctx, w, h, o = {}) {
  const f = 1 / (150 * (o.scale || 1)), sp = o.spread ?? 1, seed = o.seed || 3, flip = !!o.flip;
  lineScreen(ctx, 0, 0, w, h, {
    pitch: o.pitch || 6, step: 3, color: o.color || PAL.dark, seed, max: 1.06, wobble: (o.pitch || 6) * 0.28,
    tone: (x, y) => {
      const g = flip ? 1 - y / h : y / h;
      const n = fbm(x * f + seed * 3.1, y * f * 0.5 + seed, 4);
      const fine = fbm(x * f * 5 + 9, y * f * 1.4, 2);
      const v = g * 1.55 - 0.3 + (n - 0.5) * 1.5 * sp + (fine - 0.5) * 0.35 * sp;
      return v <= 0 ? 0 : v >= 1 ? 1.06 : v * v * (3 - 2 * v);
    },
  });
}
