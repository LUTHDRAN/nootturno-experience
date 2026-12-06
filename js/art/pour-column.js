// The giant Doric capital the glass stands on (seen in profile, left half only) and the closing ledge.
// Coordinates are design units scaled by k (= nx.u) so line pitch stays in CSS px.
import { PAL } from '../core/nx.js';
import { lineScreen, fbm, hash } from '../core/ink.js';

const WHITE = '#fbfaf5';
/** Layout (design units from the abacus top). Exported so the scene can place things against it. */
export const COL = { W: 1174, ABACUS: 144, FLARE: 443, STEP_A: 560, STEP_B: 604, ECH_X: 918, A_X: 594, B_X: 549, SHAFT_X: 506 };

/**
 * White slab: faint engraved grain (heavier towards the right end), a serrated shadow along the underside and,
 * with o.rule (0..1 of the height), a dark moulding line with its own row of teeth.
 */
export function paintSlab(ctx, w, h, k, seed = 1, o = {}) {
  ctx.fillStyle = WHITE; ctx.fillRect(0, 0, w, h);
  const pitch = 4.6 * k, ry = o.rule ? o.rule * h : -1e4, teeth = (o.teeth ?? 11) * k, end = o.end ?? 0.5;
  lineScreen(ctx, 0, 0, w, h, {
    pitch, step: 2, seed, max: 1.1, wobble: 0,
    tone: (x, y) => {
      const i = Math.floor(x / pitch), r = hash(i * 2.3 + seed), u = x / w;
      const head = h * (0.06 + 0.3 * hash(i * 7.7 + seed)) * (o.rule ? 1 : 0);   // on moulded slabs the end shading starts raggedly below the top
      const grain = (o.grain ?? 0.05 * r * r) + (y > head ? end * Math.max(0, u - 0.66) ** 2 * 7 * (0.4 + 0.6 * r) : 0);
      const start = h - teeth * (0.55 + 0.6 * r), under = y > start ? 0.25 + 0.9 * (y - start) / (h - start) : 0;
      const d = y - ry, len = teeth * (0.5 + 0.7 * hash(i * 5.1 + seed)), hang = d > 0 && d < len ? 1 - d / len : 0;
      return Math.max(grain, under, hang);
    },
  });
  ctx.fillStyle = PAL.ink;
  if (o.rule) ctx.fillRect(0, ry - 1.2 * k, w, Math.max(1, 2.4 * k));
  ctx.fillRect(0, h - Math.max(1, 1.5 * k), w, Math.max(1, 1.5 * k));
}

/** Capital + shaft, painted into a canvas `W*k` wide and `hU*k` tall (hU = height in design units). */
export function paintCapital(ctx, hU, k) {
  const C = COL, W = C.W * k, pitch = 4.6 * k, lw = Math.max(1, 1.3 * k);
  const S = v => v * k;
  paintSlab(ctx, W, S(C.ABACUS), k, 3, { rule: 0.74, end: 1, grain: 0 });

  // echinus: flares out to the abacus; its upper part sits in shadow and breaks into rising white lines
  const flare = () => {
    ctx.beginPath();
    ctx.moveTo(0, S(C.ABACUS)); ctx.lineTo(S(C.W), S(C.ABACUS));
    ctx.bezierCurveTo(S(1040), S(C.ABACUS + 26), S(C.ECH_X + 12), S(C.ABACUS + 71), S(C.ECH_X), S(C.ABACUS + 166));
    ctx.lineTo(S(C.ECH_X), S(C.FLARE - 10)); ctx.quadraticCurveTo(S(C.ECH_X), S(C.FLARE), S(C.ECH_X - 12), S(C.FLARE));
    ctx.lineTo(0, S(C.FLARE)); ctx.closePath();
  };
  const top = C.ABACUS;
  ctx.save();
  flare(); ctx.fillStyle = WHITE; ctx.fill(); ctx.clip();
  lineScreen(ctx, 0, S(top), W, S(C.FLARE - top), {
    pitch, step: 3, seed: 6, max: 1.12, wobble: 0,
    tone: (x, y) => {
      const i = Math.floor(x / pitch), u = x / S(C.ECH_X);
      const edge = S(top + 108 + 80 * Math.min(1, u) ** 2.4 - 34 * fbm(i * 0.05, 2.2, 3) - 14 * hash(i * 3.7));
      if (y < edge) return 1.12;
      const fade = Math.max(0, 1 - (y - edge) / S(54 + 50 * hash(i * 1.9)));
      const side = 0.6 * Math.max(0, u - 0.62) ** 2 / 0.145 * (0.5 + 0.5 * hash(i * 2.9)), foot = y > S(C.FLARE - 9) ? 0.5 : 0;
      return 0.9 * fade * fade + side + foot + 0.03;
    },
  });
  ctx.restore();
  ctx.lineWidth = lw; ctx.strokeStyle = PAL.ink;
  ctx.beginPath(); ctx.moveTo(S(C.ECH_X), S(top + 166)); ctx.lineTo(S(C.ECH_X), S(C.FLARE - 10));
  ctx.quadraticCurveTo(S(C.ECH_X), S(C.FLARE), S(C.ECH_X - 12), S(C.FLARE)); ctx.lineTo(0, S(C.FLARE)); ctx.stroke();

  // annulets stepping in towards the shaft
  for (const [y0, y1, x1, seed] of [[C.FLARE, C.STEP_A, C.A_X, 4], [C.STEP_A, C.STEP_B, C.B_X, 8]]) {
    ctx.save(); ctx.translate(0, S(y0));
    ctx.beginPath(); ctx.rect(0, 0, S(x1), S(y1 - y0)); ctx.clip();
    paintSlab(ctx, S(x1), S(y1 - y0), k, seed, { teeth: 9, end: 0.2 });
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(S(x1), S(y0)); ctx.lineTo(S(x1), S(y1)); ctx.stroke();
  }

  // fluted shaft: a half cylinder whose axis is the panel's left edge, so the flutes narrow towards the right
  const y0 = S(C.STEP_B), sw = S(C.SHAFT_X), H = S(hU) - y0;
  const edges = [1, 2, 3, 4, 5].map(i => sw * Math.sin(i * Math.PI / 12));
  ctx.fillStyle = WHITE; ctx.fillRect(0, y0, sw, H);
  ctx.save(); ctx.beginPath(); ctx.rect(0, y0, sw, H); ctx.clip();
  lineScreen(ctx, 0, y0, sw, H, {
    pitch, step: 4, seed: 15, max: 0.9,
    tone: (x, y) => {
      let groove = 0;
      for (const e of edges) { const d = e - x; if (d > -pitch * 0.6 && d < S(26)) groove = Math.max(groove, d < pitch ? 0.44 : 0.34 * (1 - d / S(26)) ** 1.5); }
      const drop = hash(Math.floor(x / pitch) * 4.4), shade = Math.max(0, 1 - (y - y0) / S(10 + 34 * drop));
      return groove * (0.6 + 0.4 * fbm(x / S(20), y / S(260), 2)) + 0.3 * Math.max(0, x / sw - 0.9) / 0.1 + 0.7 * shade * shade;
    },
  });
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(sw, y0); ctx.lineTo(sw, S(hU)); ctx.stroke();
}
