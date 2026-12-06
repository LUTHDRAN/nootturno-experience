// The saint facing us beside the column (cut at the hem by the ledge), his glass arm, and the small
// "drinking" profile inset. Pose data lives in pour-saint-data.js; figure.js does the drawing.
import { PAL, lerp } from '../core/nx.js';
import { brush, path, sprite, drawSprite } from '../core/ink.js';
import { figure } from './figure.js';
import { BODY, GLASS, HAND, CREASES, PROFILE, SIP } from './pour-saint-data.js';

export const SAINT_W = BODY.box[2] - BODY.box[0]; // sprite width ÷ height

/** Front view without the glass arm; h px from the ledge line to the crown. pal recolours the cloth. */
export const saintFrontBody = (h, pal, pitch) => figure(h, BODY, pal, { pitch });

/** The little martini glass he holds (anchor = centre of the fist around its stem). */
export const glassFist = (h, fl) => figure(h, GLASS, { liquid: fl.color });

/**
 * Glass arm over the body. ctx origin = the figure's anchor (ledge line under the body axis), 1 unit = 1 px.
 * raise 0 = glass at the chest, 1 = at the lips. glass = glassFist(h, flavour).
 */
export function drawGlassArm(ctx, h, raise, glass) {
  const k = h / 1200, P = (x, y) => [(x - 410) * k, (y - 1236) * k];
  const th = 0.12 * raise, cs = Math.cos(th), sn = Math.sin(th);
  const fx = lerp(368, 357, raise), fy = lerp(640, 456, raise);
  const T = ([x, y]) => P(fx + x * cs - y * sn, fy + x * sn + y * cs);        // hand-local -> px
  const ex = lerp(202, 238, raise), ey = lerp(765, 705, raise), we = lerp(44, 38, raise), ww = 30;
  const [wx, wy] = [fx + lerp(-40, -30, raise) * cs - lerp(12, 30, raise) * sn, fy + lerp(-40, -30, raise) * sn + lerp(12, 30, raise) * cs];
  const dx = wx - ex, dy = wy - ey, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const arm = () => {
    ctx.beginPath(); ctx.moveTo(...P(ex + nx * we, ey + ny * we)); ctx.lineTo(...P(wx + nx * ww, wy + ny * ww));
    ctx.lineTo(...P(wx - nx * ww, wy - ny * ww)); ctx.lineTo(...P(ex - nx * we, ey - ny * we)); ctx.closePath();
  };
  const hand = () => path(ctx, HAND.map(T), true, 5);
  drawSprite(ctx, glass, ...P(fx, fy), 1, th);
  ctx.save();
  // the forearm comes out from behind the lifted sleeve's trimmed edge
  ctx.beginPath(); ctx.rect(P(197, 0)[0], -h, h, h); ctx.clip();
  // outline both shapes first, then fill: only the outer contour of their union keeps its line
  ctx.lineWidth = Math.max(1.6, h * 0.006); ctx.strokeStyle = PAL.ink; ctx.lineJoin = 'round'; ctx.fillStyle = PAL.skin;
  arm(); ctx.stroke(); hand(); ctx.stroke();
  arm(); ctx.fill(); hand(); ctx.fill();
  // the sleeve's shadow bites into the arm as engraved teeth
  for (let i = 0; i < 10; i++) {
    const t = (i + 0.5) / 10 * 2 - 1, len = (40 + 70 * Math.abs(Math.sin(i * 2.4))) * (0.55 + 0.45 * raise + 0.4 * (t > 0));
    const sx = ex + nx * we * t, sy = ey + ny * we * t;
    brush(ctx, [P(sx - ux * 14, sy - uy * 14), P(sx + ux * len, sy + uy * len)], { w: we * k * 0.15, profile: v => 1 - v, raw: true });
  }
  for (const [t, s0, s1] of [[0.55, 0.4, 0.82], [0.15, 0.55, 0.9]]) {
    const o = we * t;
    brush(ctx, [P(ex + nx * o + ux * L * s0, ey + ny * o + uy * L * s0), P(ex + nx * o * 0.75 + ux * L * s1, ey + ny * o * 0.75 + uy * L * s1)], { w: 2.4 * k, color: '#6f6a64' });
  }
  ctx.restore();
  CREASES.forEach((c, i) => brush(ctx, c.map(T), { w: (i < 4 ? 2.6 : 2) * k, color: i < 4 ? PAL.ink : '#6f6a64' }));
}

/** Whole figure as one sprite (lab/compare): o.pal, o.raise (omit for no arm). */
export function drinkSaint(h, o = {}) {
  const body = saintFrontBody(h, o.pal, o.pitch);
  if (o.raise == null) return body;
  const fist = glassFist(h, { color: o.liquid || PAL.blue });
  return sprite(body.w, body.h, body.ax, body.ay, ctx => { drawSprite(ctx, body, body.ax, body.ay); ctx.translate(body.ax, body.ay); drawGlassArm(ctx, h, o.raise, fist); });
}

/** Profile bust of the inset (anchor = frame's bottom-left; h = frame height). o.sip adds the glass hand. */
export function drinkProfile(h, o = {}) {
  const bust = figure(h, PROFILE, o.pal, { pitch: o.pitch || Math.max(2.2, h * 0.02) });
  if (o.sip == null) return bust;
  const sip = sipHand(h, { color: o.liquid || PAL.blue });
  return sprite(bust.w, bust.h, bust.ax, bust.ay, ctx => { drawSprite(ctx, bust, bust.ax, bust.ay); drawSprite(ctx, sip, 1.32 * h, (0.875 - 0.2 * o.sip) * h); });
}
export const sipHand = (h, fl) => figure(h, SIP, { liquid: fl.color }, { pitch: Math.max(2.2, h * 0.02) });

/** Small inset: the saint in profile on red; `sip` 0..1 lifts the glass towards his mouth. */
export function paintDrinkInset(ctx, w, h, bust, hand, sip = 0) {
  ctx.fillStyle = PAL.red; ctx.fillRect(0, 0, w, h);
  const s = w / (bust.w || 1) < 1 ? w / bust.w : 1;
  drawSprite(ctx, bust, 0, h, s);
  drawSprite(ctx, hand, (1.32 - 0.03 * sip) * h * s, h - (0.125 + 0.2 * sip) * h * s, s);
}
