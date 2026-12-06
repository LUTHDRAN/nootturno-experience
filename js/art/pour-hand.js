// The pour: an engraved arm reaching over a tilted glass bottle, and the martini glass below it.
// Everything is authored in design units; callers scale the context by nx.u first.
import { PAL } from '../core/nx.js';
import { sprite, drawSprite } from '../core/ink.js';
import { drawBottle } from './bottle.js';
import { figure } from './figure.js';
import { ARM, THUMB } from './pour-hand-data.js';

export const POUR = { H: 579, WR: 0.26, GRIP: 0.44, REST: 0.955, MAX: 0.74 };
const WHITE = '#fbfaf5';
const UNIT = 562.5; // design units per figure unit of the traced hand

/** Bake the hand for a design-unit scale k (= nx.u): {arm, thumb, k}. */
export function pourHand(k) {
  const o = { pitch: 4.6 * k };
  return { arm: figure(UNIT * k, ARM, {}, o), thumb: figure(UNIT * k, THUMB, {}, o), k };
}

/**
 * Draw arm, bottle and thumb. (gx, gy) = grip point, tilt = extra clockwise rotation while pouring (rad),
 * level = how full the bottle is (0..1 of the body), fl = flavour {color, deep}, art = pourHand(k).
 */
export function drawPourer(ctx, gx, gy, tilt, level, fl, art) {
  const { H, WR, GRIP, REST } = POUR;
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(tilt);
  drawSprite(ctx, art.arm, 0, 0, 1 / art.k);
  ctx.save();
  ctx.rotate(REST);
  drawBottle(ctx, 0, GRIP * H, H, fl.color, {
    wr: WR, glass: true, pitch: 4.6,
    liquid: { color: fl.color, deep: fl.deep, level, tilt: REST + tilt },
  });
  ctx.restore();
  drawSprite(ctx, art.thumb, 0, 0, 1 / art.k);
  ctx.restore();
}

/** Hand + bottle as one sprite (lab/compare). h = px per figure unit; o.tilt, o.level, o.color, o.deep. */
export function pourHandFig(h, o = {}) {
  const k = h / UNIT, art = pourHand(k), [x0, y0, x1, y1] = [-0.57, -0.42, 0.56, 0.4];
  return sprite((x1 - x0) * h, (y1 - y0) * h, -x0 * h, -y0 * h, ctx => {
    ctx.translate(-x0 * h, -y0 * h); ctx.scale(k, k);
    drawPourer(ctx, 0, 0, o.tilt || 0, o.level ?? 0.86, { color: o.color || PAL.blue, deep: o.deep || '#1c79ab' }, art);
  });
}

/** Tip of the stopper in the caller's coordinates: where the stream leaves the bottle. */
export function mouthOf(gx, gy, tilt) {
  const a = POUR.REST + tilt, r = POUR.H * (1 - POUR.GRIP);
  return [gx + Math.sin(a) * r, gy - Math.cos(a) * r];
}

export const GLASS = { R: 129, D: 128, STEM: 250, FOOT: 62 };

/** Martini glass with its rim centre at (cx, y); fill 0..1; `wave` wobbles the surface while pouring. */
export function drawGlass(ctx, cx, y, fill, fl, wave = 0, t = 0) {
  const { R, D, STEM, FOOT } = GLASS;
  ctx.save();
  ctx.translate(cx, y);
  ctx.lineJoin = 'round';
  // stem + foot
  ctx.beginPath();
  ctx.moveTo(-9, D + 8); ctx.bezierCurveTo(-7, D + 60, -7, D + STEM - 70, -11, D + STEM - 26);
  ctx.bezierCurveTo(-16, D + STEM - 6, -FOOT, D + STEM - 6, -FOOT, D + STEM + 2);
  ctx.bezierCurveTo(-FOOT * 0.6, D + STEM + 12, FOOT * 0.6, D + STEM + 12, FOOT, D + STEM + 2);
  ctx.bezierCurveTo(FOOT, D + STEM - 6, 16, D + STEM - 6, 11, D + STEM - 26);
  ctx.bezierCurveTo(7, D + STEM - 70, 7, D + 60, 9, D + 8);
  ctx.closePath();
  ctx.fillStyle = WHITE; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = PAL.ink; ctx.stroke();
  // bowl: straight sides that round into the stem; the liquid sits inside with a rounded bottom
  const bowl = () => {
    ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.lineTo(26, D * 0.86); ctx.quadraticCurveTo(12, D * 0.97, 9, D + 16);
    ctx.lineTo(-9, D + 16); ctx.quadraticCurveTo(-12, D * 0.97, -26, D * 0.86); ctx.closePath();
  };
  const side = x => D * 0.86 * (1 - Math.max(0, Math.abs(x) - 26) / (R - 26));   // depth of the glass wall at x
  bowl(); ctx.fillStyle = WHITE; ctx.fill();
  ctx.save(); ctx.clip();
  const sy = 7 + (1 - fill) * D * 0.8, yb = D * 0.6, xl = v => (R - 15) * (1 - v / (D * 0.9));
  ctx.beginPath();
  ctx.moveTo(-R, sy + Math.sin(t * 9) * wave);
  ctx.quadraticCurveTo(0, sy - Math.sin(t * 7) * wave * 1.6, R, sy + Math.cos(t * 8) * wave);
  ctx.lineTo(R, D + 4); ctx.lineTo(-R, D + 4); ctx.closePath();
  ctx.save(); ctx.clip();
  ctx.beginPath(); ctx.moveTo(-xl(0), 0); ctx.lineTo(xl(0), 0); ctx.lineTo(xl(yb), yb); ctx.quadraticCurveTo(0, yb + 34, -xl(yb), yb); ctx.closePath();
  ctx.fillStyle = fl.color; ctx.fill();
  ctx.restore();
  // engraved comb where the liquid meets the glass wall
  ctx.strokeStyle = WHITE; ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (let i = -24; i <= 24; i++) {
    const x = i * 5.1, h0 = side(x) - 3, len = 13 + 15 * Math.abs(Math.sin(i * 1.7));
    ctx.moveTo(x, h0); ctx.lineTo(x, Math.max(sy, h0 - len));
  }
  ctx.stroke();
  ctx.restore();
  bowl(); ctx.lineWidth = 1.3; ctx.strokeStyle = PAL.ink; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, R, 4.5, 0, 0, 6.283); ctx.fillStyle = WHITE; ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Falling stream from (x0, y0) to (x1, y1), strength 0..1. */
export function drawStream(ctx, x0, y0, x1, y1, k, fl, t) {
  if (k < 0.02) return;
  const w = 4 + 9 * k, mx = x0 + (x1 - x0) * 0.25 + 26 * k, my = y0 + 26;
  ctx.save();
  ctx.lineCap = 'round'; ctx.strokeStyle = fl.color;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1 + Math.sin(t * 11) * 1.5, y1);
  ctx.lineWidth = w; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = w * 0.22; ctx.setLineDash([18, 26]); ctx.lineDashOffset = -t * 260;
  ctx.stroke();
  ctx.restore();
}
