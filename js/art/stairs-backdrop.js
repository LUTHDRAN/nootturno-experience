// 2D pieces of the stairs scene: painted sky/dune backdrop behind the 3D stair, the floating
// engraved sphere, and the red portal disc texture.
import { PAL, mk } from '../core/nx.js';
import { brush, lineScreen, fbm, rng } from '../core/ink.js';

const GROUND = '#f6f2e8', SKY = '#8a8580', PENCIL = '#4a4546';

/** Sky + clouds + dune lines for a w×h panel (composition matches the pinned camera). */
export function paintBackdrop(ctx, w, h) {
  ctx.fillStyle = GROUND; ctx.fillRect(0, 0, w, h);
  const hz = 0.478 * h;

  // dark sky block, upper right
  ctx.fillStyle = SKY;
  ctx.fillRect(0.47 * w, 0, 0.53 * w, hz);

  // cumulus eating into it along a diagonal, plus a low bank behind the monolith
  ctx.fillStyle = GROUND; // same paper as the land, so only the edge against the dark sky reads
  ctx.beginPath();
  ctx.moveTo(0.4 * w, hz); ctx.lineTo(0.4 * w, 0); ctx.lineTo(0.5 * w, 0); ctx.lineTo(0.55 * w, 0.14 * h);
  ctx.lineTo(0.61 * w, 0.32 * h); ctx.lineTo(0.7 * w, 0.42 * h); ctx.lineTo(0.76 * w, hz); ctx.closePath(); ctx.fill();
  const puffs = [
    [0.5, 0.01, 0.06], [0.525, 0.085, 0.065], [0.55, 0.17, 0.07], [0.575, 0.26, 0.06], [0.605, 0.33, 0.062], [0.645, 0.385, 0.055],
    [0.69, 0.43, 0.05], [0.73, 0.455, 0.035], [0.56, 0.06, 0.03], [0.6, 0.2, 0.028], [0.655, 0.335, 0.026],
    [0.9, 0.462, 0.028], [0.935, 0.455, 0.036], [0.975, 0.46, 0.03], [1.0, 0.45, 0.03], [0.865, 0.47, 0.016],
    [0.585, 0.035, 0.014], [0.61, 0.075, 0.011], [0.63, 0.16, 0.012], [0.87, 0.425, 0.008], [0.89, 0.418, 0.006],
  ];
  ctx.beginPath();
  for (const [x, y, r] of puffs) { ctx.moveTo(x * w + r * h, y * h); ctx.arc(x * w, y * h, r * h, 0, 6.283); }
  ctx.fill();
  // the cloud's cream-side edge is only hinted with a pencil contour
  ctx.strokeStyle = '#ddd6c8'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (const [x, y, r] of [[0.42, 0.4, 0.06], [0.43, 0.27, 0.07], [0.455, 0.15, 0.065], [0.47, 0.04, 0.06]]) {
    ctx.moveTo(x * w + Math.cos(2) * r * h, y * h + Math.sin(2) * r * h); ctx.arc(x * w, y * h, r * h, 2, 4.6);
  }
  ctx.stroke();
  ctx.fillStyle = GROUND; ctx.fillRect(0, hz, w, h - hz);

  // rippled sand: faint horizontal engraving, denser toward the foreground
  lineScreen(ctx, 0, hz, w, h - hz, {
    pitch: 5, step: 4, angle: Math.PI / 2, color: '#d4ccbb', seed: 12, max: 0.5, wobble: 1.6, wobbleLen: 60,
    tone: (x, y) => { const v = (y - hz) / (h - hz); return Math.max(0, fbm(x / 170, y / 60, 3) - 0.42) * (0.5 + 1.4 * v); },
  });

  // dune crests
  const line = (pts, wd = 1.2) => brush(ctx, pts.map(([x, y]) => [x * w, y * h]), { w: wd, color: PENCIL, profile: t => 0.55 + 0.45 * Math.sin(Math.PI * t) });
  line([[0, 0.507], [0.14, 0.49], [0.29, 0.5], [0.43, 0.478]]);
  line([[0, 0.565], [0.11, 0.548], [0.235, 0.562]]);
  line([[0.705, 0.61], [0.8, 0.565], [0.92, 0.585], [1, 0.57]]);
  line([[0.8, 0.5], [0.9, 0.482], [1, 0.497]]);
  line([[0.23, 0.72], [0.3, 0.7], [0.36, 0.715]], 1);
  line([[0.78, 0.74], [0.9, 0.7], [1, 0.73]], 1);
  // loose pencil scratches in the empty sky
  const r = rng(5);
  for (const [x, y, a, l] of [[0.03, 0.31, -0.55, 0.11], [0.38, 0.39, -0.1, 0.05], [0.2, 0.12, -0.3, 0.04], [0.82, 0.2, 1.1, 0.04], [0.77, 0.33, 0.9, 0.03]]) {
    const dx = Math.cos(a) * l * w, dy = Math.sin(a) * l * w;
    brush(ctx, [[x * w, y * h], [x * w + dx / 2, y * h + dy / 2 + r() * 2], [x * w + dx, y * h + dy]], { w: 1.2, color: x > 0.5 ? '#3c3839' : PENCIL });
  }
}

/** The floating sphere: paper-white ball with fine diagonal engraving, d px across. */
export function paintSphere(ctx, d) {
  const c = d / 2, R = d / 2 - 1.5;
  ctx.clearRect(0, 0, d, d);
  ctx.save();
  ctx.beginPath(); ctx.arc(c, c, R, 0, 6.283); ctx.fillStyle = '#f8f5ee'; ctx.fill(); ctx.clip();
  const lx = -0.5, ly = -0.62, lz = 0.6;
  lineScreen(ctx, 0, 0, d, d, {
    pitch: Math.max(2.4, d * 0.0105), step: 2, angle: -0.8, color: '#353132', seed: 2, max: 0.82, wobble: 0.5,
    tone: (x, y) => {
      const nx = (x - c) / R, ny = (y - c) / R, zz = 1 - nx * nx - ny * ny;
      if (zz <= 0) return 0.75;
      const lam = nx * lx + ny * ly + Math.sqrt(zz) * lz;
      const grain = (fbm(x / (d * 0.07), y / (d * 0.07), 2) - 0.5) * 0.12;
      // almost bare paper: the engraving only gathers along the shaded lower-right rim
      const dark = Math.max(0, 0.5 - lam);
      return dark <= 0 ? 0 : Math.max(0, 0.08 + 1.5 * Math.pow(dark, 1.35) + grain * (0.4 + dark * 3));
    },
  });
  ctx.fillStyle = '#2b2728';
  for (const [x, y, s] of [[0.045, 0.5, 0.008], [0.62, 0.26, 0.005], [0.78, 0.71, 0.006], [0.3, 0.83, 0.004], [0.5, 0.12, 0.003]]) {
    ctx.beginPath(); ctx.ellipse(c + (x - 0.5) * d, c + (y - 0.5) * d, s * d, s * d * 1.6, 0.4, 0, 6.283); ctx.fill();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(c, c, R, 0, 6.283); ctx.lineWidth = 1.2; ctx.strokeStyle = PAL.ink; ctx.stroke();
}

/** Red portal disc with a dark tuft of scribbles on its crown (texture canvas, px square). */
export function discCanvas(px = 384) {
  const m = mk(px, px, 1), ctx = m.ctx, c = px / 2, R = px * 0.47, r = rng(3);
  ctx.beginPath(); ctx.arc(c, c, R, 0, 6.283); ctx.fillStyle = PAL.red; ctx.fill();
  ctx.save(); ctx.clip();
  for (let i = 0; i < 26; i++) {
    const a0 = -2.3 + r() * 1.5, rr = R * (0.9 + r() * 0.12), len = 0.12 + r() * 0.3;
    const pts = [0, 0.5, 1].map(t => [c + Math.cos(a0 + len * t) * rr, c + Math.sin(a0 + len * t) * rr]);
    brush(ctx, pts, { w: px * (0.006 + r() * 0.012), color: '#2a1012' });
  }
  ctx.restore();
  return m.c;
}
