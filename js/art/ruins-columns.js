// Leaning marble columns whose upper part is shattered into drums and shards.
import { PAL, lerp, clamp } from '../core/nx.js';
import { lineScreen, rng, fbm } from '../core/ink.js';

const poly = (ctx, p) => { ctx.beginPath(); p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };

/**
 * (x, y) = top centre of the axis, w = shaft width, len = length along the axis,
 * tilt = radians off vertical (top leans left), crack = length of the shattered zone from the top.
 */
export function column(ctx, { x, y, w, len, tilt, crack, seed = 1 }) {
  const r = rng(seed), hw = w / 2, lw = Math.max(0.9, w * 0.0085), pitch = Math.max(3, w * 0.036);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-tilt);
  ctx.lineJoin = 'round'; ctx.strokeStyle = PAL.ink;

  // intact shaft below the break, with a jagged upper edge
  const top = [], slope = (r() - 0.5) * w * 0.4;
  for (let i = 0; i <= 7; i++) top.push([-hw + (w * i) / 7, crack + (r() - 0.5) * w * 0.16 + (i / 7 - 0.5) * slope]);
  poly(ctx, [...top, [hw, len], [-hw, len]]);
  ctx.fillStyle = PAL.white; ctx.fill();
  ctx.save(); ctx.clip();
  // ctx is rotated, so the screen's lines run along the shaft like fluting
  lineScreen(ctx, -hw, crack - w, w, len - crack + w, {
    pitch, seed, max: 0.8, wobble: pitch * 0.1, step: 4,
    tone: (vx, u) => {
      const v = vx / hw;
      const edge = v > 0.55 ? 0.07 + 0.26 * (v - 0.55) * 2.2 : v < -0.8 ? 0.08 + (-0.8 - v) * 0.8 : 0;
      const scratch = fbm(vx * 0.35 + seed, u * 0.006, 2) > 0.66 ? 0.11 : 0;
      return Math.max(edge, scratch);
    },
  });
  ctx.fillStyle = PAL.ink; ctx.lineWidth = lw;
  for (let u = crack + w * (0.9 + r() * 0.6); u < len; u += w * (1.5 + r())) {
    const a = (r() - 0.5) * w * 0.12, b = (r() - 0.5) * w * 0.12, side = r() < 0.5 ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(-hw, u + a); ctx.quadraticCurveTo(0, u + w * 0.07, hw, u + b); ctx.stroke();
    poly(ctx, [[side * hw, u - w * 0.03], [side * hw * 0.8, u + (side < 0 ? a : b) + w * 0.02], [side * hw, u + w * 0.07]]); ctx.fill();
  }
  ctx.restore();
  poly(ctx, [...top, [hw, len], [-hw, len]]); ctx.lineWidth = lw * 1.3; ctx.stroke();

  // black core so tight cracks read as ink; at the rim the red shows through
  poly(ctx, [[-hw * 0.82, crack * 0.12], [hw * 0.82, crack * 0.16], [hw * 0.95, crack + w * 0.03], [-hw * 0.95, crack + w * 0.03]]);
  ctx.fillStyle = PAL.ink; ctx.fill();

  // crack network: keep splitting the largest piece of the shattered zone along a random line
  const area = P => { let a = 0; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; a += P[i][0] * q[1] - q[0] * P[i][1]; } return Math.abs(a) / 2; };
  const cut = (P, px, py, nx, ny) => {
    const A = [], B = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], dp = (p[0] - px) * nx + (p[1] - py) * ny, dq = (q[0] - px) * nx + (q[1] - py) * ny;
      (dp >= 0 ? A : B).push(p);
      if (dp * dq < 0) { const t = dp / (dp - dq), m = [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; A.push(m); B.push(m); }
    }
    return [A, B];
  };
  let pieces = [[[-hw, -w * 0.5], [hw, -w * 0.5], ...top.slice().reverse()]];
  for (let n = 0; n < 60 && pieces.length < 16 + Math.round(crack / w * 5); n++) {
    pieces.sort((a, b) => area(b) - area(a));
    const P = pieces.shift();
    let px = 0, py = 0;
    for (const q of P) { px += q[0] / P.length; py += q[1] / P.length; }
    px += (r() - 0.5) * w * 0.16; py += (r() - 0.5) * w * 0.16;
    // through the middle: across the shaft (drum joints), along it, or diagonally
    const t = r(), ang = t < 0.45 ? (r() - 0.5) * 0.6 : t < 0.65 ? 1.57 + (r() - 0.5) * 0.5 : (r() < 0.5 ? 0.8 : -0.8) + (r() - 0.5) * 0.5;
    const [A, B] = cut(P, px, py, -Math.sin(ang), Math.cos(ang));
    if (A.length > 2 && B.length > 2 && Math.min(area(A), area(B)) > w * w * 0.012) pieces.push(A, B); else pieces.push(P);
  }
  pieces.sort((a, b) => b[0][1] - a[0][1]);
  pieces.forEach((P, n) => {
    let cx = 0, cy = 0;
    for (const p of P) { cx += p[0] / P.length; cy += p[1] / P.length; }
    // pieces loosen towards the top: they shrink, drift outwards and turn a little
    const k = clamp(1 - cy / crack), k2 = k * k, sc = 1 - 0.035 - 0.05 * k * r(), rot = (r() - 0.5) * 0.3 * k2;
    const dv = (cx / hw) * w * 0.09 * k2 + (r() - 0.5) * w * 0.05 * k, du = -r() * w * 0.12 * k2;
    const cs = Math.cos(rot) * sc, sn = Math.sin(rot) * sc;
    const Q = P.map(([px, py]) => [cx + dv + (px - cx) * cs - (py - cy) * sn + (r() - 0.5) * w * 0.02, cy + du + (px - cx) * sn + (py - cy) * cs + (r() - 0.5) * w * 0.02]);
    if (r() < 0.3) { const off = lw * (1.5 + 2.5 * k); poly(ctx, Q.map(([px, py]) => [px + off, py + off * 0.9])); ctx.fillStyle = PAL.ink; ctx.fill(); }
    poly(ctx, Q); ctx.fillStyle = PAL.white; ctx.fill();
    const hatch = r() < 0.2, g = r() * 6.283, gx = Math.cos(g), gy = Math.sin(g);
    ctx.save(); ctx.clip();
    lineScreen(ctx, cx + dv - w, cy + du - w, w * 2, w * 2, {
      pitch: pitch * 0.8, seed: seed + n, max: 0.8, step: 3,
      tone: (px, py) => { const d = ((px - cx - dv) * gx + (py - cy - du) * gy) / w + (hatch ? 0.08 : -0.2); return d > 0 ? (hatch ? 0.36 : 0.12) * Math.min(1, d * 7) : 0; },
    });
    ctx.restore();
    poly(ctx, Q); ctx.lineWidth = lw * 0.85; ctx.stroke();
    if (r() < 0.5 && Q.length > 3) { // hairline that stops inside the piece
      const a = Q[0], b = Q[1], c = Q[Math.floor(Q.length / 2) + 1] || Q[2], t = 0.3 + r() * 0.4, e = 0.35 + r() * 0.4;
      const mx = lerp(a[0], b[0], t), my = lerp(a[1], b[1], t);
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(lerp(mx, c[0], e), lerp(my, c[1], e)); ctx.lineWidth = lw * 0.6; ctx.stroke();
    }
  });
  ctx.restore();
}
