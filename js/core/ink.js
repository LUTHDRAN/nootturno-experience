// 2D "engraving" toolkit: seeded noise, amplitude-modulated line screens, tapered ink strokes.
import { PAL, mk } from './nx.js';

export function rng(seed = 1) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Smooth 2D value noise in 0..1. */
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; }
  return s / n;
}

/**
 * Fill a rectangle with wavy parallel lines whose thickness follows tone(x, y) (0 = none, 1 = solid).
 * This is the signature "engraved" look. Clip the context first to restrict it to a shape.
 * opts: pitch, step, tone, color, wobble, wobbleLen, seed, min, max, angle (radians, 0 = vertical lines)
 */
export function lineScreen(ctx, x0, y0, w, h, o = {}) {
  const pitch = o.pitch || 5, step = o.step || 3, tone = o.tone || (() => 0.5);
  const wob = o.wobble ?? pitch * 0.2, wl = o.wobbleLen || 46, seed = o.seed || 1;
  const max = o.max ?? 1, min = o.min ?? 0.03, ang = o.angle || 0;
  let cs = 1, sn = 0, ox = 0, oy = 0;
  ctx.save();
  ctx.fillStyle = o.color || PAL.ink;
  if (ang) {
    ox = x0 + w / 2; oy = y0 + h / 2; cs = Math.cos(ang); sn = Math.sin(ang);
    ctx.translate(ox, oy); ctx.rotate(ang);
    const r = Math.hypot(w, h) / 2;
    x0 = -r; y0 = -r; w = h = r * 2;
  }
  const n = Math.ceil(w / pitch) + 2;
  ctx.beginPath();
  for (let i = -1; i < n; i++) {
    const bx = x0 + i * pitch + pitch / 2;
    const p1 = hash(i * 7.3 + seed) * 6.283, p2 = hash(i * 3.1 + seed * 1.7) * 6.283;
    let run = null;
    for (let yy = y0; yy <= y0 + h + step; yy += step) {
      const cx = bx + Math.sin(yy / wl + p1) * wob + Math.sin(yy / (wl * 0.37) + p2) * wob * 0.35;
      const tn = ang ? tone(ox + cx * cs - yy * sn, oy + cx * sn + yy * cs) : tone(cx, yy);
      const hw = tn <= min ? 0 : Math.min(max, tn) * pitch * 0.5;
      if (hw > 0.1) (run ||= []).push(cx, yy, hw);
      else if (run) { emit(ctx, run); run = null; }
    }
    if (run) emit(ctx, run);
  }
  ctx.fill();
  ctx.restore();
}
function emit(ctx, r) {
  if (r.length < 6) return;
  ctx.moveTo(r[0] - r[2], r[1]);
  for (let k = 3; k < r.length; k += 3) ctx.lineTo(r[k] - r[k + 2], r[k + 1]);
  for (let k = r.length - 3; k >= 0; k -= 3) ctx.lineTo(r[k] + r[k + 2], r[k + 1]);
  ctx.closePath();
}

/** Turn a painted canvas into a tone sampler: darkness × alpha → 0..1 (coords in the canvas' CSS px). */
export function toneOf(m) {
  const W = m.c.width, H = m.c.height, s = m.dpr;
  const d = m.ctx.getImageData(0, 0, W, H).data;
  return (x, y) => {
    const ix = (x * s) | 0, iy = (y * s) | 0;
    if (ix < 0 || iy < 0 || ix >= W || iy >= H) return 0;
    const i = (iy * W + ix) * 4;
    return (1 - (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255) * (d[i + 3] / 255);
  };
}

/**
 * Engrave soft shading: `paint(tctx, w, h)` draws grayscale shading (black = full ink, transparent = none)
 * on a low-res scratch canvas, which is then rendered as a line screen over (0,0,w,h) of `ctx`.
 */
export function engrave(ctx, w, h, paint, o = {}) {
  const t = mk(w, h, o.res || 0.5);
  paint(t.ctx, w, h);
  lineScreen(ctx, 0, 0, w, h, { ...o, tone: toneOf(t) });
}

/** Catmull-Rom resample of [[x,y],...] into a dense polyline. */
export function spline(pts, seg = 10) {
  const out = [], n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(pts[n - 1]);
  return out;
}

/**
 * Tapered brush stroke through points. width(t) defaults to a pointed-both-ends nib.
 * opts: w (max width), color, seg, profile(t)->0..1, closed path is NOT supported.
 */
export function brush(ctx, pts, o = {}) {
  const P = o.raw ? pts : spline(pts, o.seg || 8), n = P.length;
  if (n < 2) return;
  const W = (o.w || 3) / 2, prof = o.profile || (t => Math.pow(Math.sin(Math.PI * t), 0.6));
  const L = [], Rr = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const hw = W * prof(i / (n - 1));
    L.push([P[i][0] - dy * hw, P[i][1] + dx * hw]);
    Rr.push([P[i][0] + dy * hw, P[i][1] - dx * hw]);
  }
  ctx.beginPath();
  ctx.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(L[i][0], L[i][1]);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(Rr[i][0], Rr[i][1]);
  ctx.closePath();
  ctx.fillStyle = o.color || PAL.ink;
  ctx.fill();
}

/** Trace a smooth closed/open path through points (for fills/clips). */
export function path(ctx, pts, closed = true, seg = 8) {
  const P = closed ? spline([pts[pts.length - 1], ...pts, pts[0], pts[1]], seg).slice(seg, -seg) : spline(pts, seg);
  ctx.beginPath();
  ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
  if (closed) ctx.closePath();
}

/** Puffy cumulus silhouette sitting on baseline y, as one filled path of overlapping circles. */
export function cloud(ctx, x, y, w, h, seed = 1, fill = PAL.white) {
  const r = rng(seed), n = Math.max(5, Math.round(w / (h * 0.35)));
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = i / n, env = Math.pow(Math.sin(Math.PI * t), 0.7);
    const rad = h * (0.22 + 0.3 * r()) * (0.45 + 0.75 * env);
    const cx = x + t * w, cy = y - env * h * 0.55 * (0.6 + 0.5 * r());
    ctx.moveTo(cx + rad, cy); ctx.arc(cx, cy, rad, 0, 6.2832);
    ctx.rect(cx - rad, cy, rad * 2, y - cy + 1);
  }
  ctx.fill();
}

/** A baked sprite: canvas + CSS size + anchor point. */
export function sprite(w, h, ax, ay, draw, dpr) {
  const m = mk(w, h, dpr);
  draw(m.ctx, w, h);
  return { c: m.c, w, h, ax, ay };
}
export function drawSprite(ctx, s, x, y, scale = 1, rot = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (alpha !== 1) ctx.globalAlpha *= alpha;
  ctx.drawImage(s.c, -s.ax * scale, -s.ay * scale, s.w * scale, s.h * scale);
  ctx.restore();
}
