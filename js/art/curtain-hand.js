// The engraved hand that reaches through the curtain, traced from the reference: back of the hand towards us,
// index and middle finger hooked above, ring finger curled onto the thumb, a bead pinched under the thumb tip,
// solid black shadow under fingers, hand and forearm that frays into engraving lines along the arm.
import { mk, PAL } from '../core/nx.js';
import { brush, lineScreen, toneOf, sprite, spline } from '../core/ink.js';
import { SIL, HOLES, DARK } from './curtain-hand-data.js';

export const DW = 1700, DH = 1300;   // design space of the traced outlines
export const PINCH = [150, 392];     // thumb tip (sprite anchor)
export const HAND_ASPECT = DH / DW;
const SKIN = '#f7f3e9', ANG = -1.335; // engraving lines run along the forearm, ~13° below horizontal

const poly = (ctx, a) => { ctx.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) ctx.lineTo(a[i], a[i + 1]); ctx.closePath(); };
// the silhouette is drawn as a smooth curve through the traced points; the blacks only feed the shadow map
const round = a => { const p = []; for (let i = 0; i < a.length; i += 2) p.push([a[i], a[i + 1]]); return spline([p[p.length - 1], ...p, p[0], p[1]], 4).slice(4, -4).flat(); };
const EDGE = [SIL, ...HOLES].map(round);
const outline = ctx => { ctx.beginPath(); EDGE.forEach(e => poly(ctx, e)); };

/**
 * Shadow map: the traced blacks smeared along the engraving direction, so edges that cross the lines fray into
 * long comb teeth while edges that run with them stay crisp. `far` = a long soft reach up the back of the hand.
 */
function shadow(W, k, far) {
  const t = mk(W, DH * k, 0.5), c = t.ctx, px = k * 0.5; // canvas filter lengths are bitmap px, not design px
  const dx = Math.cos(ANG + Math.PI / 2), dy = Math.sin(ANG + Math.PI / 2);
  c.scale(k, k);
  const pass = (blur, alpha, ox, oy, x0) => {
    c.save();
    c.beginPath(); c.rect(x0, 0, DW, DH); c.clip();
    c.translate(ox, oy);
    c.filter = `blur(${(blur * px).toFixed(2)}px)`; c.fillStyle = `rgba(0,0,0,${alpha})`;
    c.beginPath(); poly(c, DARK); c.fill();
    c.restore();
  };
  if (far) { pass(34, 0.5, -16, -52, 0); pass(20, 0.4, -8, -24, 0); return toneOf(t); }
  // additive: a crisp core at half strength + the smear, so thin finger shadows keep a solid middle
  c.globalCompositeOperation = 'lighter';
  pass(2.4, 0.5, 0, 0, 0);
  const N = 9, reach = 24;
  for (let i = 0; i < N; i++) { const d = ((i / (N - 1)) * 2 - 1) * reach; pass(1.2, 0.62 / N, d * dx, d * dy, 0); }
  pass(17, 0.62, -6, -19, 440);
  // close the sliver of skin left between the traced blacks and the traced silhouette (underside of arm and fingers)
  const rim = mk(W, DH * k, 0.5), r = rim.ctx;
  r.scale(k, k); r.lineJoin = 'round';
  r.beginPath(); poly(r, DARK); r.lineWidth = 13; r.fill(); r.stroke();
  r.globalCompositeOperation = 'destination-in';
  outline(r); r.lineWidth = 12; r.stroke();
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(rim.c, 0, 0);
  return toneOf(t);
}

/**
 * Bake the hand `W` css px wide (design width DW). Anchor = the thumb tip.
 * opts.lines: only the extra engraving lines (transparent sprite, same anchor) for the breathing shimmer.
 */
export function handSprite(W, o = {}) {
  const k = W / DW;
  return sprite(W, DH * k, PINCH[0] * k, PINCH[1] * k, ctx => {
    const T = shadow(W, k, o.lines);
    ctx.scale(k, k);
    if (!o.lines) { outline(ctx); ctx.fillStyle = SKIN; ctx.fill('evenodd'); }
    ctx.save();
    outline(ctx); ctx.clip('evenodd');
    lineScreen(ctx, 0, 0, DW, DH, {
      pitch: 6.9, step: 2.5 / k, wobble: 1.5, wobbleLen: 34, angle: ANG, seed: 9, max: 1.7, min: 0.06,
      tone: o.lines
        ? (x, y) => T(x * k, y * k) * 0.62
        : (x, y) => { const v = T(x * k, y * k); return v < 0.9 ? v : v + (v - 0.9) * 8; },
    });
    ctx.restore();
    if (o.lines) return;

    // pale nicks where light bites into the finger shadows (knuckle creases, nails)
    const nick = (pts, w) => brush(ctx, pts, { w, color: SKIN });
    for (let i = 0; i < 5; i++) nick([[107 + i * 16.5, 161 - i * 5.2], [113 + i * 16.6, 152 - i * 5.5], [122 + i * 16.6, 146 - i * 5.2]], 7.5 - i * 0.5);
    nick([[266, 230], [290, 223], [314, 226]], 11); nick([[221, 250], [244, 246], [266, 245]], 8);
    for (let i = 0; i < 5; i++) nick([[116 + i * 19, 339 - i * 17], [128 + i * 19, 334 - i * 17.5], [138 + i * 19.5, 334 - i * 18]], 6);
    nick([[338, 356], [352, 346], [366, 344]], 5); nick([[364, 340], [376, 334], [388, 336]], 5);
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(360, 207, 4.5, 0, 6.2832); ctx.fill();
    // thumb nail, crease at the thumb joint, the pinched bead
    brush(ctx, [[148, 348], [170, 341], [188, 350], [194, 372]], { w: 4.2 });
    brush(ctx, [[122, 385], [150, 392], [186, 396]], { w: 5 });
    ctx.lineWidth = 3; ctx.strokeStyle = PAL.ink; ctx.fillStyle = SKIN;
    ctx.beginPath(); ctx.ellipse(202, 411, 14, 17, 0.2, 0, 6.2832); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(323, 490, 4.5, 0, 6.2832); ctx.fill();
  });
}

/** Lab hook: (h, opts) => sprite with h = px height of DH. */
export const handFig = (h, o) => handSprite(h / HAND_ASPECT, o);
