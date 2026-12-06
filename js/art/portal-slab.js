// Baked textures for the portal scene: the hatched monolith face with its red disc, and a cloud.
import { PAL, mk, smooth } from '../core/nx.js';
import { lineScreen, brush, rng, vnoise, fbm, cloud } from '../core/ink.js';

/** World-space proportions shared with the 3D scene. */
export const SLAB = { w: 12, h: 22, discR: 3.85, discY: 4.75 };

export function slabCanvas(W = 1280) {
  const H = Math.round((W * SLAB.h) / SLAB.w), k = W / SLAB.w;
  const m = mk(W, H, 1), ctx = m.ctx, r = rng(7);
  const cx = W / 2, cy = H - SLAB.discY * k, R = SLAB.discR * k, pitch = W / 180;

  const rr = 0.45 * k;
  const outline = () => {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H - rr);
    ctx.quadraticCurveTo(W, H, W - rr, H); ctx.lineTo(rr, H); ctx.quadraticCurveTo(0, H, 0, H - rr); ctx.closePath();
  };
  ctx.save(); outline(); ctx.clip();
  ctx.fillStyle = '#f7f5ee'; ctx.fillRect(0, 0, W, H);
  // broken engraving lines; heavier towards the edges, the foot and around the disc
  lineScreen(ctx, 0, 0, W, H, {
    pitch, step: 4, seed: 21, wobble: pitch * 0.32, wobbleLen: 60, max: 0.78,
    tone: (x, y) => {
      const d = Math.hypot(x - cx, y - cy) / R;
      let t = vnoise(x * 0.41, y * 0.0125) > 0.46 ? 0.2 + 0.2 * fbm(x * 0.004, y * 0.003, 3) : 0;
      t += 0.22 * smooth(1.16, 1.0, d) * vnoise(x * 0.3, y * 0.03);
      t += 0.5 * smooth(H - 1.1 * k, H - 0.15 * k, y) * (0.4 + 0.6 * vnoise(x * 0.3, y * 0.02));
      t += 0.22 * smooth(0.35 * k, 0, Math.min(x, W - x));
      return t;
    },
  });
  // slit running up from the disc
  const sw = 0.13 * k;
  ctx.fillStyle = PAL.grayDk; ctx.fillRect(cx - sw, 0, sw * 2, cy - R * 0.9);
  for (const s of [-1, 1]) brush(ctx, [[cx + s * sw, 0], [cx + s * sw * 1.05, (cy - R) * 0.5], [cx + s * sw, cy - R * 0.93]], { w: k * 0.045, profile: () => 1 });

  // spiky crescent shadow hugging the disc (upper-left, right flank, a little lower-left)
  for (const [a0, a1, n, len] of [[3.05, 4.7, 170, 0.8], [5.25, 6.85, 150, 0.7], [2.1, 2.7, 40, 0.35]]) {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = a0 + (a1 - a0) * t + (r() - 0.5) * 0.02;
      const env = Math.sin(Math.PI * t) ** 0.6, L = k * len * env * (0.2 + 1.0 * r() * r());
      const ca = Math.cos(a), sa = Math.sin(a), tw = a + 1.15, r0 = R * 0.985;
      const x0 = cx + ca * r0, y0 = cy + sa * r0;
      brush(ctx, [[x0, y0], [x0 + Math.cos(tw) * L * 0.5 + ca * L * 0.25, y0 + Math.sin(tw) * L * 0.5 + sa * L * 0.25], [x0 + Math.cos(tw) * L, y0 + Math.sin(tw) * L]],
        { w: k * (0.03 + 0.05 * env), profile: p => 1 - p * 0.95 });
    }
  }

  // the disc and its scribbled rings
  ctx.fillStyle = PAL.red; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.clip();
  ctx.strokeStyle = PAL.ink; ctx.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const band = r() < 0.6 ? 0.42 + r() * 0.3 : 0.12 + r() * 0.82;
    const rad = R * band, a = r() * 6.283, len = (0.08 + r() * 0.5) * (0.5 / band), bias = 0.55 + 0.45 * Math.sin(a * 2 + 1.3);
    if (r() > bias) continue;
    ctx.globalAlpha = 0.55 + r() * 0.4; ctx.lineWidth = k * (0.014 + 0.034 * r());
    ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * R * 0.05, cy + (r() - 0.5) * R * 0.05, rad, rad * (0.96 + r() * 0.08), 0, a, a + len); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.restore();

  // contact shadow along the foot
  for (let x = 0; x < W; x += pitch * 0.8) {
    const h0 = k * (0.06 + 0.2 * r() * r());
    brush(ctx, [[x, H], [x + (r() - 0.5) * 3, H - h0 * 0.5], [x + (r() - 0.5) * 4, H - h0]], { w: pitch * 0.9, profile: p => 1 - p * 0.8 });
  }
  ctx.restore();
  ctx.lineWidth = Math.max(2, k * 0.025); ctx.strokeStyle = PAL.ink; outline(); ctx.stroke();

  // chipped right edge level with the disc: a bite out of the stone and the shadowed break below it
  const chip = [[W + 2, cy - 0.62 * k], [W - 0.2 * k, cy - 0.4 * k], [W - 0.1 * k, cy - 0.16 * k], [W + 2, cy - 0.02 * k]];
  const poly = pts => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
  ctx.globalCompositeOperation = 'destination-out'; poly(chip); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath(); chip.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  ctx.fillStyle = PAL.grayDk;
  poly([[W - 0.1 * k, cy - 0.16 * k], [W - 0.52 * k, cy - 0.02 * k], [W - 0.2 * k, cy + 0.08 * k], [W - 0.3 * k, cy + 0.3 * k], [W, cy + 0.22 * k], [W, cy - 0.02 * k]]); ctx.fill();
  brush(ctx, [[W - 0.5 * k, cy - 0.02 * k], [W - 0.85 * k, cy - 0.2 * k], [W - 1.05 * k, cy - 0.55 * k]], { w: k * 0.03 });
  return m.c;
}

export function cloudCanvas(w = 640, h = 220) {
  const m = mk(w, h, 1);
  cloud(m.ctx, w * 0.04, h, w * 0.92, h * 0.82, 14, PAL.paper); // paper-coloured: only reads against the gray sky
  return m.c;
}
