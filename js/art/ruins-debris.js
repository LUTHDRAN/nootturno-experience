// Stone debris shared by the ruins panel and the temple title band: hatched chips and motion dashes.
import { PAL } from '../core/nx.js';
import { lineScreen, path, sprite, rng } from '../core/ink.js';

/**
 * Stone chip sprite, `s` px across, hatched on one side.
 * opts: outline (ink contour), round (pebble instead of shard), tone (hatch weight 0..1), bias (hatched share, -0.3..0.3)
 */
export function chip(s, seed, o = {}) {
  const r = rng(seed), n = 5 + Math.floor(r() * 3), sq = 0.5 + r() * 0.4, rot = r() * 6.283;
  const cs = Math.cos(rot), sn = Math.sin(rot), pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + (r() - 0.5) * 0.6, rad = (0.35 + r() * 0.13) * s;
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad * sq;
    pts.push([s / 2 + x * cs - y * sn, s / 2 + x * sn + y * cs]);
  }
  const ha = r() * 6.283, hx = Math.cos(ha), hy = Math.sin(ha), tone = o.tone ?? 0.55;
  const trace = ctx => {
    if (o.round) return path(ctx, pts);
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  };
  return sprite(s, s, s / 2, s / 2, ctx => {
    ctx.lineJoin = 'round';
    trace(ctx); ctx.fillStyle = PAL.white; ctx.fill();
    ctx.save(); ctx.clip();
    lineScreen(ctx, 0, 0, s, s, {
      pitch: Math.min(5, Math.max(2.4, s * 0.05)), step: 2, seed, max: 0.9,
      tone: (x, y) => { const d = ((x - s / 2) * hx + (y - s / 2) * hy) / s + (o.bias ?? 0.06); return d > 0 ? tone * Math.min(1, d * 6) : 0; },
    });
    ctx.restore();
    if (o.outline) { trace(ctx); ctx.lineWidth = Math.max(0.8, s * 0.022); ctx.strokeStyle = PAL.ink; ctx.stroke(); }
  });
}

/** `n` seeded streak descriptors: x, y, len, ph (phase), sp (speed) all in 0..1-ish ranges. */
export function streaks(n, seed) {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ x: r(), y: r(), len: 0.45 + r(), ph: r(), sp: 0.5 + r() }));
}

/**
 * Add one motion dash to the current path: it slides along `ang` and swells/shrinks over its cycle.
 * (x, y) = centre of travel, len = max dash length, travel = distance covered per cycle, u = cycle position 0..1
 */
export function dash(ctx, x, y, len, ang, travel, u) {
  const dx = Math.cos(ang), dy = Math.sin(ang), k = (u - 0.5) * travel, l = len * Math.sin(Math.PI * u) * 0.5;
  if (l < 0.6) return;
  ctx.moveTo(x + dx * (k - l), y + dy * (k - l));
  ctx.lineTo(x + dx * (k + l), y + dy * (k + l));
}
