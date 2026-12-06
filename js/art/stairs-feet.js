// Close-up inset: the robe's trimmed hem swinging over the saint's bare feet on the rippled stone.
import { PAL } from '../core/nx.js';
import { path, brush, lineScreen, fbm, spline } from '../core/ink.js';

const HEM = [[0.07, -0.06], [0.11, 0.12], [0.165, 0.3], [0.21, 0.4], [0.255, 0.33], [0.3, 0.2], [0.35, 0.29], [0.44, 0.4], [0.55, 0.41], [0.635, 0.3], [0.668, 0.12], [0.675, -0.06]];
const FAR = [[0.205, 0.3], [0.19, 0.5], [0.185, 0.62], [0.2, 0.7], [0.25, 0.73], [0.3, 0.7], [0.315, 0.6], [0.3, 0.46], [0.3, 0.3]];
const NEAR = [[0.5, 0.3], [0.485, 0.5], [0.495, 0.66], [0.535, 0.8], [0.61, 0.885], [0.69, 0.87], [0.74, 0.76], [0.735, 0.56], [0.7, 0.4], [0.69, 0.3]];

export function paintFeet(ctx, w, h) {
  const P = a => a.map(([x, y]) => [x * w, y * h]);
  const lw = Math.max(1, h * 0.008), pitch = Math.max(3, h * 0.026);
  ctx.fillStyle = '#f8f5ee'; ctx.fillRect(0, 0, w, h);
  // stone: horizontal ripples gathering under the feet, bare paper towards the corners
  lineScreen(ctx, 0, 0, w, h, {
    pitch, step: 3, angle: Math.PI / 2, color: '#77716c', seed: 6, max: 0.55, wobble: pitch * 0.45, wobbleLen: 30,
    tone: (x, y) => {
      const u = x / w, v = y / h, band = Math.max(0, 1 - Math.abs(u - 0.47) * 2.7) * Math.max(0, (v - 0.36) * 1.9);
      return band * (0.25 + 0.55 * fbm(x / 70, y / 26, 3)) + (v > 0.9 ? 0.12 : 0);
    },
  });
  // contact shadows
  for (const [pts, t] of [[[[0.16, 0.7], [0.25, 0.68], [0.34, 0.71], [0.3, 0.78], [0.19, 0.77]], 0.6], [[[0.45, 0.78], [0.6, 0.84], [0.76, 0.82], [0.72, 0.95], [0.52, 0.94]], 0.7]]) {
    ctx.save(); path(ctx, P(pts)); ctx.clip();
    lineScreen(ctx, 0, 0, w, h, { pitch: pitch * 0.62, angle: Math.PI / 2, tone: () => t, color: '#2b2728', seed: 4 });
    ctx.restore();
  }

  ctx.strokeStyle = PAL.ink; ctx.lineWidth = lw; ctx.lineJoin = 'round';
  const foot = (pts, shade) => {
    ctx.save(); path(ctx, P(pts)); ctx.fillStyle = PAL.skin; ctx.fill(); ctx.clip();
    lineScreen(ctx, 0, 0, w, h, { pitch: pitch * 0.6, step: 2, angle: 0.35, color: PAL.ink, seed: 8, max: 0.85, tone: shade });
    ctx.restore(); path(ctx, P(pts)); ctx.stroke();
  };
  // far foot: toes gripping the stone
  foot(FAR, (x, y) => Math.max(0, (x / w - 0.275) * 9) * 0.6);
  for (let i = 0; i < 4; i++) brush(ctx, P([[0.208 + i * 0.024, 0.6], [0.212 + i * 0.024, 0.66], [0.218 + i * 0.024, 0.705]]), { w: h * 0.012 });
  // near foot seen from behind: heel and ankle, shadowed along its inner edge
  foot(NEAR, (x, y) => { const u = x / w, v = y / h; return Math.max(0, (0.56 - u) * 7 + (v - 0.6) * 1.2) + Math.max(0, (v - 0.78) * 3); });
  brush(ctx, P([[0.64, 0.5], [0.675, 0.58], [0.655, 0.67]]), { w: h * 0.014 });
  brush(ctx, P([[0.58, 0.44], [0.57, 0.6], [0.6, 0.76]]), { w: h * 0.008 });

  // hem: horizontal engraving, dark ornamental band studded with gold along the edge
  ctx.save();
  path(ctx, P(HEM)); ctx.fillStyle = PAL.gold; ctx.fill(); ctx.clip();
  lineScreen(ctx, 0, 0, w, h, {
    pitch: pitch * 0.72, step: 2, angle: Math.PI / 2, color: '#8a6a14', seed: 2, max: 0.8, wobble: 0.6,
    tone: (x, y) => 0.2 + 0.3 * Math.abs(Math.sin((x / w) * 17 + 1)) + (y / h) * 0.5,
  });
  const edge = spline(P(HEM.slice(1, -1).map(([x, y], i, a) => [x + (i < 3 ? 0.018 : i > a.length - 3 ? -0.016 : 0), y - 0.045])), 10);
  brush(ctx, edge, { raw: true, w: h * 0.1, color: '#2a1f0c', profile: () => 1 });
  ctx.fillStyle = PAL.gold;
  for (let i = 3; i < edge.length - 2; i += 4) {
    const [x, y] = edge[i], s = h * 0.021;
    ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath(); ctx.fill();
  }
  brush(ctx, edge.map(([x, y]) => [x, y - h * 0.075]), { raw: true, w: h * 0.012, color: '#2a1f0c', profile: () => 1 });
  ctx.restore();
  path(ctx, P(HEM)); ctx.stroke();
}
