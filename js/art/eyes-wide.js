// Startled close-up after the drink: static engraved face (baked once, taller than the panel so it can drift
// inside it) + live eyeballs on top. x = fractions of the panel width, y = panel heights from the image top.
import { PAL, mk } from '../core/nx.js';
import { brush, lineScreen, path, spline, rng, hash, vnoise } from '../core/ink.js';

/** Height of the face image in panel heights; the panel shows a window of it. */
export const FACE_H = 1.36;
/** Eye centres, eyeball half-width; `nose` = which side the nose is on. EYE_Y = their mean height. */
export const EYES = [{ x: 0.2955, y: 0.742, ew: 0.071, nose: 1, seed: 6 }, { x: 0.654, y: 0.679, ew: 0.08, nose: -1, seed: 7 }];
export const EYE_Y = 0.71;
const PALE = '#f1eee6', RY = 0.73; // eyeball height / width

// brow spines [x, y, thickness], inner end heaviest
const BROWS = [
  [[0.208, 0.475, 0.016], [0.228, 0.42, 0.03], [0.254, 0.372, 0.044], [0.287, 0.33, 0.062], [0.323, 0.305, 0.1], [0.358, 0.298, 0.135], [0.394, 0.29, 0.115], [0.419, 0.262, 0.04]],
  [[0.52, 0.25, 0.1], [0.553, 0.245, 0.13], [0.588, 0.245, 0.085], [0.624, 0.262, 0.09], [0.66, 0.29, 0.082], [0.696, 0.325, 0.07], [0.726, 0.375, 0.055], [0.742, 0.41, 0.03]],
];
// broken lines down both sides of the nose: [y, length, weight]
const NOSE = [
  [0.427, [[0.27, 0.05, 0.4], [0.36, 0.04, 0.3], [0.44, 0.07, 0.5], [0.56, 0.05, 0.4], [0.71, 0.08, 1], [0.83, 0.05, 0.6], [0.96, 0.1, 1.2], [1.1, 0.05, 0.5], [1.2, 0.06, 0.9]]],
  [0.498, [[0.27, 0.1, 0.5], [0.41, 0.08, 0.5], [0.55, 0.04, 0.3], [0.76, 0.05, 0.8], [0.91, 0.14, 1.2], [1.08, 0.05, 0.6], [1.21, 0.05, 0.9]]],
];

/** Everything except the eyeballs: red end strips, hair with pale strands, hatched face, brows, lids, creases. */
export function bakeFace(w, h) {
  const H = FACE_H * h, m = mk(w, H), ctx = m.ctx, r = rng(21);
  const P = a => a.map(([x, y]) => [x * w, y * h]);
  const ink = (pts, wd, o) => brush(ctx, P(pts), { w: wd * w, ...o });
  ctx.fillStyle = PAL.ink; ctx.fillRect(0, 0, w, H);

  ctx.fillStyle = PAL.red; // red strips at both ends, nibbled by the hair
  path(ctx, P([[-0.01, -0.02], [0.08, -0.02], [0.076, 0.2], [0.06, 0.6], [0.046, 1], [0.04, 1.4], [-0.01, 1.4]]), true, 6); ctx.fill();
  path(ctx, P([[0.878, -0.02], [1.01, -0.02], [1.01, 1.4], [0.912, 1.4], [0.906, 1.1], [0.89, 0.65], [0.884, 0.3]]), true, 6); ctx.fill();

  // pale strands combed down the left: long bowed sweeps, then a fine sheaf hugging the cheek
  for (let i = 0; i < 9; i++) {
    const b = 0.088 + i * 0.0135 + r() * 0.003, y0 = -0.05 + i * 0.03 + r() * 0.05, ph = r() * 3;
    ink([[b + 0.075, y0 - 0.22], [b + 0.034, y0], [b + 0.01, y0 + 0.24], [b, y0 + 0.5], [b + 0.008, y0 + 0.85], [b + 0.024, y0 + 1.2], [b + 0.03, y0 + 1.5]],
      0.0026 + r() * 0.002, { color: PALE, seg: 10, profile: t => Math.max(0, 1.15 * Math.abs(Math.sin(t * 6 + ph)) ** 0.5 - 0.15) });
  }
  for (let i = 0; i < 11; i++) {
    const b = 0.164 + i * 0.0036, y0 = 0.5 + r() * 0.12 - i * 0.012;
    ink([[b + 0.014, y0], [b + 0.003, y0 + 0.3], [b, y0 + 0.6], [b + 0.003, y0 + 0.95]], 0.0013, { color: PALE });
  }
  for (const [x, y, l] of [[0.842, 0.2, 0.12], [0.85, 0.95, 0.09], [0.868, 0.62, 0.07], [0.83, 1.18, 0.1]]) ink([[x - 0.003, y], [x, y + l]], 0.0018, { color: PALE });

  const pitch = Math.max(2.6, w * 0.0036), sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  ctx.save();
  path(ctx, P([[0.205, -0.02], [0.198, 0.2], [0.186, 0.55], [0.176, 0.9], [0.168, 1.2], [0.165, 1.4], [0.828, 1.4], [0.822, 1.14], [0.813, 0.89], [0.788, 0.56], [0.754, 0.15], [0.735, -0.02]]), true, 8);
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip();
  lineScreen(ctx, 0, 0, w, H, {
    pitch, step: 3, seed: 9, max: 0.7,
    tone: (x, y) => { // forehead in grey, cheeks nearly bare, a halo of shadow around each socket
      const u = x / w, v = y / h;
      let t = 0.05 + 0.2 * (1 - sm(0.3, 0.95, v)) + 1.1 * Math.max(0, Math.abs(u - 0.495) - 0.28);
      for (const e of EYES) t += 0.16 * Math.max(0, 1 - Math.hypot((u - e.x) / 0.12, (v - e.y + 0.04) / 0.36));
      return t;
    },
  });
  ink([[0.665, -0.02], [0.698, 0.15], [0.745, 0.365], [0.79, 0.57]], 0.0036, { profile: () => 1 }); // stray lock across the temple

  ctx.fillStyle = PAL.ink;
  BROWS.forEach((B, bi) => { // ragged brows: jittered thickness along a spine
    const S = spline(B, 7), up = [], dn = [];
    S.forEach(([x, y], i) => {
      const k = Math.min(B.length - 2, Math.floor(i / 7)), th = B[k][2] + (B[k + 1][2] - B[k][2]) * (i / 7 - k);
      const n = vnoise(i * 0.55, 3 + bi * 9), spike = hash(i * 3.7 + bi) > 0.8 ? 0.35 : 0;
      up.push([x * w, (y - th * (0.3 + 0.5 * n)) * h]); dn.unshift([x * w + (hash(i + bi) - 0.5) * w * 0.004, (y + th * (0.35 + 0.4 * (1 - n) + spike)) * h]);
    });
    ctx.beginPath(); for (const [x, y] of [...up, ...dn]) ctx.lineTo(x, y); ctx.fill();
  });
  for (const [x, list] of NOSE) for (const [y, l, wt] of list) {
    const j = (r() - 0.5) * 0.014, lean = (r() - 0.5) * 0.012, ph = r() * 3;
    ink([[x + j, y], [x + j + lean * 0.7 + 0.004 * (r() - 0.5), y + l * 0.5], [x + j + lean, y + l]], 0.0062 * wt,
      { profile: t => Math.sin(Math.PI * t) ** 0.5 * (0.55 + 0.45 * Math.abs(Math.sin(t * 7 + ph))) });
  }
  for (const e of EYES) { // lids: heavy and ragged above and at the inner corner, a thin line below; creases around
    const cx = e.x * w, cy = e.y * h, a = e.ew * w, b = a * RY, n = 84, s = e.nose;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const th = (i / n) * 6.2832, c = Math.cos(th), sn = Math.sin(th), up = Math.max(0, -sn), inner = Math.max(0, c * s);
      const rag = (vnoise(i * 0.42, e.seed) - 0.5) * (0.03 + 0.2 * up + 0.22 * inner) + (vnoise(i * 1.9, e.seed + 4) - 0.5) * 0.1 * (up + inner);
      const t = 0.045 + 0.36 * up ** 1.4 + 0.3 * inner ** 2.5 + rag, rr = 1 / Math.hypot(c / a, sn / b) + Math.max(0.03, t) * a;
      ctx.lineTo(cx + c * rr, cy + sn * rr);
    }
    ctx.fill();
    const o = -s; // outer side
    for (const [dx, dy, ex, ey, wd] of [[1.02, 0.42, 1.18, 0.62, 0.05], [1.12, 0.3, 1.34, 0.44, 0.04], [1.24, 0.66, 1.36, 0.92, 0.045], [1.5, 0.78, 1.62, 0.98, 0.04], [0.9, 0.68, 0.98, 0.84, 0.035]])
      brush(ctx, [[cx + o * dx * a, cy + dy * a], [cx + o * (dx + ex) / 2 * a, cy + (dy + ey) / 2 * a + a * 0.02], [cx + o * ex * a, cy + ey * a]], { w: a * wd });
    ctx.strokeStyle = PAL.ink; ctx.lineCap = 'round';
    for (const [rad, lw, a0, a1] of [[1.5, 0.03, 0.34, 0.66], [1.78, 0.024, 0.4, 0.58]]) {
      ctx.lineWidth = a * lw; ctx.setLineDash([a * 0.14, a * 0.1, a * 0.05, a * 0.09]);
      ctx.beginPath(); ctx.ellipse(cx, cy - a * 0.05, a * rad * 0.8, a * rad * 0.74, 0, Math.PI * a0, Math.PI * a1); ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  ctx.restore();
  return m;
}

/** Live layer: both eyeballs. opts: iris, deep, pupil 0..1, look [x,y], jx/jy px jitter, dy = px shift of the face image */
export function drawWideEyes(ctx, w, h, o) {
  for (const e of EYES) {
    const cx = e.x * w + (o.jx || 0), cy = e.y * h + (o.dy || 0) + (o.jy || 0), a = e.ew * w, r = rng(e.seed);
    const ir = a * 0.66, ix = cx + a * 0.04 * e.nose + (o.look?.[0] || 0) * a * 0.14, iy = cy + a * 0.22 + (o.look?.[1] || 0) * a * 0.08;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy, a, a * RY, 0, 0, 6.2832);
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip();
    ctx.strokeStyle = 'rgba(22,19,20,.42)'; ctx.lineWidth = Math.max(1, a * 0.011); ctx.beginPath(); // lid shadow hatch
    for (let x = -a; x < a; x += a * 0.05) { ctx.moveTo(cx + x, cy - a * RY); ctx.lineTo(cx + x, cy - a * RY * (0.78 - 0.2 * (x / a) ** 2)); }
    ctx.stroke();
    ctx.beginPath(); ctx.arc(ix, iy, ir, 0, 6.2832); ctx.fillStyle = o.iris; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(ix - ir * 1.02, iy + ir * 0.12, ir * 0.8, 0, 6.2832); ctx.fill(); // lit side
    ctx.fillStyle = o.deep; ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.arc(ix, iy - ir * 1.42, ir * 1.1, 0, 6.2832); ctx.fill(); // lid shadow
    ctx.globalAlpha = 1; ctx.strokeStyle = o.deep; ctx.lineWidth = a * 0.012; ctx.beginPath();
    for (let i = 0; i < 44; i++) {
      const th = (i / 44) * 6.2832 + r() * 0.1, r0 = ir * (0.7 + r() * 0.18);
      ctx.moveTo(ix + Math.cos(th) * r0, iy + Math.sin(th) * r0); ctx.lineTo(ix + Math.cos(th) * ir, iy + Math.sin(th) * ir);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = a * 0.034; ctx.beginPath(); ctx.arc(ix, iy, ir, 0, 6.2832); ctx.stroke();
    ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(ix, iy, ir * o.pupil * 1.06, ir * o.pupil * 0.97, 0, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = ir * 0.08; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(ix, iy, ir * 0.84, -0.62, 0.36); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ix - ir * Math.max(0.4, o.pupil * 0.8), iy - ir * 0.34, ir * 0.11, 0, 6.2832); ctx.fill();
    ctx.restore();
  }
}
