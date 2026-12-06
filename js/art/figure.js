// Data-driven figure renderer. Every view of the saint is a list of layers in "figure units"
// (1 = body height, origin at the feet, y negative upward) so all views share one drawing style:
// flat fills, thin ink outlines, engraved line-screen shading and tapered ink strokes.
import { PAL, mk } from '../core/nx.js';
import { brush, lineScreen, toneOf, sprite, spline } from '../core/ink.js';

/** Default palette. Pass overrides (e.g. { robe: flavor.color, shade: flavor.deep }) to recolour. */
export const SAINT = {
  robe: PAL.gold, shade: '#3d2b0a', dark: '#2a1d18', skin: PAL.skin, hair: '#211815', ink: PAL.ink, white: PAL.white, pale: '#e9e4d8',
};

function trace(ctx, pts, seg) {
  if (seg <= 1) { ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); return; }
  const P = spline([pts[pts.length - 1], ...pts, pts[0], pts[1]], seg).slice(seg, -seg);
  ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.closePath();
}

/**
 * figure(h, spec, pal?, opts?) -> sprite {c, w, h, ax, ay} (anchor = feet origin).
 * spec = { box: [x0, y0, x1, y1], layers: [...] }  — box is the canvas extent in figure units.
 * Layers (drawn in order):
 *   { fill: 'robe'|'dark'|'skin'|'hair'|'white'|'#hex', pts, holes?, seg? (smoothing, 0/1 = straight edges, default 3),
 *     line? (outline weight factor, 0 = none, default 1), shade?: [ops], shadeColor? }
 *       shade ops paint darkness (0..1) that is engraved as lines inside the shape:
 *       ['flat', t] | ['lin', x0, y0, x1, y1, t0, t1] | ['blob', x, y, rx, ry, t, rot?] | ['fold', pts, width, t]
 *   { ink: pts, w? (default 0.008), color?, flat? (uniform width), seg? }      tapered brush stroke / stripe
 *   { hatch: pts, tone, angle?, color?, pitch? }                                flat hatch patch inside a polygon
 *   { clip: pts, layers: [...], seg? }                                          nested layers clipped to a shape
 * opts: pitch (line pitch px), flat (single silhouette colour: draws every fill in that colour, nothing else)
 */
export function figure(h, spec, pal = {}, o = {}) {
  const C = { ...SAINT, ...pal }, [x0, y0, x1, y1] = spec.box;
  const W = (x1 - x0) * h, H = (y1 - y0) * h, ax = -x0 * h, ay = -y0 * h;
  const X = x => ax + x * h, Y = y => ay + y * h, P = a => a.map(([x, y]) => [X(x), Y(y)]);
  const pitch = o.pitch || Math.max(2.4, h * 0.011), lw = Math.max(0.9, h * 0.0036);
  const col = c => C[c] || c;

  const draw = (ctx, layers) => {
    for (const L of layers) {
      if (L.fill) {
        const pts = P(L.pts), seg = L.seg ?? 3;
        const shape = () => { ctx.beginPath(); trace(ctx, pts, seg); for (const hl of L.holes || []) trace(ctx, P(hl), seg); };
        shape(); ctx.fillStyle = o.flat || col(L.fill); ctx.fill('evenodd');
        if (o.flat) continue;
        if (L.shade) {
          const t = mk(W, H, 0.5), tc = t.ctx;
          for (const op of L.shade) {
            tc.filter = 'none';
            if (op[0] === 'flat') { tc.fillStyle = `rgba(0,0,0,${op[1]})`; tc.fillRect(0, 0, W, H); }
            else if (op[0] === 'lin') {
              const g = tc.createLinearGradient(X(op[1]), Y(op[2]), X(op[3]), Y(op[4]));
              g.addColorStop(0, `rgba(0,0,0,${op[5]})`); g.addColorStop(1, `rgba(0,0,0,${op[6]})`);
              tc.fillStyle = g; tc.fillRect(0, 0, W, H);
            } else if (op[0] === 'blob') {
              tc.filter = `blur(${Math.min(op[3], op[4]) * h * 0.5}px)`; tc.fillStyle = `rgba(0,0,0,${op[5]})`;
              tc.beginPath(); tc.ellipse(X(op[1]), Y(op[2]), op[3] * h, op[4] * h, op[6] || 0, 0, 6.2832); tc.fill();
            } else if (op[0] === 'fold') {
              const q = spline(P(op[1]), 6);
              tc.filter = `blur(${op[2] * h * 0.3}px)`; tc.strokeStyle = `rgba(0,0,0,${op[3]})`; tc.lineWidth = op[2] * h; tc.lineCap = 'round'; tc.lineJoin = 'round';
              tc.beginPath(); tc.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) tc.lineTo(q[i][0], q[i][1]); tc.stroke();
            }
          }
          ctx.save(); shape(); ctx.clip('evenodd');
          lineScreen(ctx, 0, 0, W, H, { pitch, tone: toneOf(t), color: col(L.shadeColor || 'shade'), step: 2, min: 0.09, max: 0.93, seed: 7 });
          ctx.restore();
        }
        if (L.line !== 0) { shape(); ctx.lineWidth = lw * (L.line ?? 1); ctx.strokeStyle = C.ink; ctx.stroke(); }
      } else if (o.flat) continue;
      else if (L.ink) {
        brush(ctx, P(L.ink), { w: (L.w || 0.008) * h, color: col(L.color || 'ink'), seg: L.seg || 8, ...(L.flat ? { profile: () => 1 } : {}) });
      } else if (L.hatch) {
        ctx.save(); ctx.beginPath(); trace(ctx, P(L.hatch), L.seg ?? 3); ctx.clip();
        lineScreen(ctx, 0, 0, W, H, { pitch: L.pitch || pitch, tone: () => L.tone ?? 0.4, angle: L.angle || 0, color: col(L.color || 'ink'), step: 2, seed: 3 });
        ctx.restore();
      } else if (L.clip) {
        ctx.save(); ctx.beginPath(); trace(ctx, P(L.clip), L.seg ?? 3); ctx.clip(); draw(ctx, L.layers); ctx.restore();
      }
    }
  };
  return sprite(W, H, ax, ay, ctx => { ctx.lineJoin = 'round'; ctx.lineCap = 'round'; draw(ctx, spec.layers); });
}
