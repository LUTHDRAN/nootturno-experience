// Hall exit inset: the robe's hem with its ringed trim and the saint's bare feet on red, mid-step.
// Baked as layers so the scene can swing the feet under the hem while the page scrolls.
import { PAL, mk, clamp } from '../core/nx.js';
import { brush, lineScreen, path, spline } from '../core/ink.js';

const TAN = '#dcc37d', LINE = '#2a1f0c';
// Shapes in panel fractions (x of width, y of height), read off the reference close-up.
const BELL = [[0.309, -0.03], [0.306, 0.232], [0.321, 0.42], [0.344, 0.522], [0.382, 0.587], [0.434, 0.551], [0.491, 0.493], [0.549, 0.428], [0.59, 0.341], [0.61, 0.217], [0.621, 0.072], [0.625, -0.03]];
const HEM = BELL.slice(2, 11);
const TRIM_MID = [[0.337, 0.45], [0.353, 0.496], [0.387, 0.539], [0.434, 0.507], [0.491, 0.449], [0.546, 0.384], [0.581, 0.304], [0.598, 0.203], [0.608, 0.072]];
const TRIM_IN = [[0.345, 0.4], [0.361, 0.449], [0.39, 0.49], [0.431, 0.461], [0.486, 0.406], [0.538, 0.345], [0.569, 0.275], [0.585, 0.188], [0.594, 0.072]];
const WEDGE = [[-0.03, -0.03], [0.165, -0.03], [0.12, 0.07], [0.05, 0.15], [-0.03, 0.18]];
const SCRAP = [[0.705, -0.03], [0.79, -0.03], [0.786, 0.06], [0.75, 0.1], [0.715, 0.07]];
const LINING = [[0.622, -0.03], [0.652, 0.0], [0.658, 0.11], [0.645, 0.18], [0.626, 0.16], [0.616, 0.06]];
const NEAR = [[0.39, 0.38], [0.39, 0.572], [0.382, 0.681], [0.371, 0.797], [0.369, 0.884], [0.379, 0.942], [0.399, 0.967], [0.422, 0.974], [0.445, 0.968], [0.468, 0.959], [0.491, 0.936], [0.503, 0.881], [0.492, 0.768], [0.475, 0.667], [0.461, 0.572], [0.46, 0.38]];
const NEAR_TOES = [[0.39, 0.884, 0.393, 0.95], [0.413, 0.884, 0.416, 0.957], [0.439, 0.884, 0.439, 0.957], [0.467, 0.876, 0.469, 0.944]];
const FAR = [[0.56, 0.28], [0.613, 0.26], [0.621, 0.377], [0.642, 0.435], [0.653, 0.493], [0.647, 0.551], [0.63, 0.583], [0.61, 0.591], [0.59, 0.583], [0.569, 0.565], [0.552, 0.529], [0.546, 0.478], [0.556, 0.42], [0.552, 0.35]];
const FAR_TOES = [[0.584, 0.536, 0.59, 0.58], [0.604, 0.543, 0.61, 0.588], [0.624, 0.539, 0.629, 0.58]];

/** Bake the inset's layers for a w×h panel: { bg, far, near, hem } canvases. */
export function bakeFeet(w, h) {
  const P = a => a.map(([x, y]) => [x * w, y * h]);
  const lw = Math.max(1, h * 0.007), pitch = Math.max(2.6, h * 0.019);
  const layer = draw => { const m = mk(w, h); m.ctx.lineJoin = m.ctx.lineCap = 'round'; draw(m.ctx); return m.c; };
  const foot = (pts, toes) => layer(ctx => {
    path(ctx, P(pts)); ctx.fillStyle = PAL.skin; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = PAL.ink; ctx.stroke();
    for (const [x0, y0, x1, y1] of toes) brush(ctx, P([[x0, y0], [x1, y1]]), { w: lw * 2.2, color: '#4a4a3c' });
  });
  // cloth = tan with fine horizontal contour lines sagging like the bell of the robe
  const cloth = (ctx, pts, x0, x1, dark) => {
    ctx.save(); path(ctx, P(pts)); ctx.fillStyle = TAN; ctx.fill(); ctx.clip();
    for (let y = -0.12 * h; y < 0.75 * h; y += pitch) {
      const row = [];
      for (let i = 0; i <= 8; i++) { const u = x0 + (x1 - x0) * i / 8, d = (u - 0.47) / 0.19; row.push([u * w, y + (1 - d * d) * 0.06 * h - (u - 0.47) * 0.1 * h]); }
      brush(ctx, row, { w: pitch * 0.95, color: LINE, seg: 3, profile: t => dark(x0 + (x1 - x0) * t) });
    }
    ctx.restore();
  };
  return {
    bg: layer(ctx => {
      ctx.fillStyle = PAL.red; ctx.fillRect(0, 0, w, h);
      lineScreen(ctx, 0, 0, w, h, {
        pitch: pitch * 0.9, angle: Math.PI / 2, color: '#a50d0c', seed: 4, wobble: 0.5,
        tone: (x, y) => 0.32 * Math.exp(-(((x / w - 0.51) / 0.2) ** 2 + ((y / h - 0.7) / 0.38) ** 2)),
      });
    }),
    far: foot(FAR, FAR_TOES),
    near: foot(NEAR, NEAR_TOES),
    hem: layer(ctx => {
      path(ctx, P(LINING)); ctx.fillStyle = '#3a2a1c'; ctx.fill();
      cloth(ctx, WEDGE, -0.03, 0.17, () => 0.42);
      cloth(ctx, SCRAP, 0.7, 0.8, () => 0.75);
      cloth(ctx, BELL, 0.29, 0.64, u => 0.3 + 0.4 * clamp((0.375 - u) / 0.07) + 0.25 * clamp((u - 0.55) / 0.07));
      ctx.save(); path(ctx, P(BELL)); ctx.clip();
      const stroke = (pts, width, color) => {
        const q = spline(P(pts), 8); ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
      };
      stroke(TRIM_MID, h * 0.105, TAN);
      stroke(TRIM_IN, lw * 1.5, LINE);
      // chain of rings along the trim, evenly spaced by arc length
      const mid = spline(P(TRIM_MID), 14), gap = h * 0.068; let acc = gap * 0.3;
      ctx.lineWidth = lw * 1.5; ctx.strokeStyle = LINE;
      for (let i = 1; i < mid.length; i++) {
        acc += Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]);
        if (acc >= gap) { acc = 0; ctx.beginPath(); ctx.ellipse(mid[i][0], mid[i][1], h * 0.031, h * 0.026, -0.5, 0, 6.2832); ctx.stroke(); }
      }
      ctx.restore();
      path(ctx, P(BELL)); ctx.lineWidth = lw; ctx.strokeStyle = PAL.ink; ctx.stroke();
      stroke(HEM, lw * 2.2, LINE);
    }),
  };
}

/** Compose the baked layers; `step` (radians) swings the feet through one stride per 2π. */
export function drawFeet(ctx, w, h, L, step = 0) {
  const s = Math.sin(step), c = Math.cos(step);
  ctx.drawImage(L.bg, 0, 0, w, h);
  ctx.drawImage(L.far, -s * 0.006 * w, -s * 0.05 * h, w, h);
  ctx.drawImage(L.near, s * 0.008 * w, s * 0.06 * h, w, h);
  ctx.drawImage(L.hem, c * 0.005 * w, -Math.abs(c) * 0.012 * h, w, h);
}
