// The Santoni bottle, drawn upright with the base centre at the origin; callers translate/rotate.
// Two looks behind one API: the colour bottle of the line-up (two ribbed cups split by a black label band,
// silver neck, knurled bulb stopper with a slot) and the clear engraved glass of the pour (liquid level, cork).
import { PAL } from '../core/nx.js';
import { lineScreen, sprite } from '../core/ink.js';

const SILVER = '#f4f1ea';
const BODY = 0.84;                 // glass body height as a fraction of the bottle height
const BAND = [0.343, 0.416];       // label band of the colour bottle (fractions of the height above the base)
const SHOULDER = 0.793;            // top of the colour body

/** Glass body outline in local coords (base centre = origin, up = -y). */
export function bodyPath(ctx, h, w, rib = 0) {
  const top = -BODY * h, r = w * 0.2, rs = w * 0.24, x = w / 2;
  const edge = (xe, y0, y1) => {
    if (!rib) return ctx.lineTo(xe, y1);
    const n = Math.max(2, Math.round(Math.abs(y1 - y0) / rib));
    for (let i = 1; i <= n; i++) {
      const ym = y0 + ((y1 - y0) * (i - 0.5)) / n, ye = y0 + ((y1 - y0) * i) / n;
      ctx.quadraticCurveTo(xe + Math.sign(xe) * rib * 0.42, ym, xe, ye);
    }
  };
  ctx.beginPath();
  ctx.moveTo(-x + r, 0);
  ctx.lineTo(x - r, 0); ctx.quadraticCurveTo(x, 0, x, -r);
  edge(x, -r, top + rs); ctx.quadraticCurveTo(x, top, x - rs, top);
  ctx.lineTo(-x + rs, top); ctx.quadraticCurveTo(-x, top, -x, top + rs);
  edge(-x, top + rs, -r); ctx.quadraticCurveTo(-x, 0, -x + r, 0);
  ctx.closePath();
}

/** One tapered cup of the colour body: half-widths a0 (at y0, lower) -> a1 (at y1, upper), scalloped flanks. */
function cup(ctx, y0, y1, a0, a1, r0, r1, rib) {
  const xa = y => a0 + ((a1 - a0) * (y0 - y)) / (y0 - y1);
  const side = (s, ya, yb) => {
    const n = Math.max(2, Math.round(Math.abs(yb - ya) / rib));
    for (let i = 1; i <= n; i++) {
      const ym = ya + ((yb - ya) * (i - 0.5)) / n, ye = ya + ((yb - ya) * i) / n;
      ctx.quadraticCurveTo(s * (xa(ym) + rib * 0.4), ym, s * xa(ye), ye);
    }
  };
  ctx.beginPath();
  ctx.moveTo(-a0 + r0, y0);
  ctx.lineTo(a0 - r0, y0); ctx.quadraticCurveTo(a0, y0, xa(y0 - r0), y0 - r0);
  side(1, y0 - r0, y1 + r1); ctx.quadraticCurveTo(a1, y1, a1 - r1, y1);
  ctx.lineTo(-a1 + r1, y1); ctx.quadraticCurveTo(-a1, y1, -xa(y1 + r1), y1 + r1);
  side(-1, y1 + r1, y0 - r0); ctx.quadraticCurveTo(-a0, y0, -a0 + r0, y0);
  ctx.closePath();
  return xa;
}

/** Neck + bulb stopper of the colour bottle. */
function knobPath(ctx, h, w) {
  const n = 0.215 * w;
  ctx.beginPath();
  ctx.moveTo(-n, -0.77 * h); ctx.lineTo(-n, -0.866 * h);
  ctx.bezierCurveTo(-0.23 * w, -0.886 * h, -0.4 * w, -0.892 * h, -0.42 * w, -0.93 * h);
  ctx.bezierCurveTo(-0.44 * w, -0.978 * h, -0.27 * w, -h, 0, -h);
  ctx.bezierCurveTo(0.27 * w, -h, 0.44 * w, -0.978 * h, 0.42 * w, -0.93 * h);
  ctx.bezierCurveTo(0.4 * w, -0.892 * h, 0.23 * w, -0.886 * h, n, -0.866 * h);
  ctx.lineTo(n, -0.77 * h);
  ctx.closePath();
}

/** Neck ring + flared cork of the glass bottle. */
function corkPath(ctx, h, w) {
  const y0 = -(BODY - 0.012) * h, y1 = -(BODY + 0.036) * h, r = 0.05 * w;
  ctx.beginPath();
  ctx.rect(-0.27 * w, y1, 0.54 * w, y0 - y1);
  ctx.moveTo(-0.2 * w, y1);
  ctx.lineTo(-0.3 * w, -h + r); ctx.quadraticCurveTo(-0.305 * w, -h, -0.3 * w + r, -h);
  ctx.lineTo(0.3 * w - r, -h); ctx.quadraticCurveTo(0.305 * w, -h, 0.3 * w, -h + r);
  ctx.lineTo(0.2 * w, y1);
  ctx.closePath();
}

/** Black band, white script, a hairline above and a dotted rule below. */
function label(ctx, w, y0, y1, text) {
  const lh = y0 - y1, bw = w * 0.9;
  ctx.fillStyle = '#fff';
  ctx.fillRect(-bw / 2, y1 + lh * 0.09, bw, Math.max(0.6, lh * 0.025));
  for (let x = -bw / 2; x < bw / 2; x += lh * 0.11) ctx.fillRect(x, y0 - lh * 0.1, lh * 0.055, Math.max(0.6, lh * 0.04));
  if (!text) return;
  // the script is taller than the band is wide: squeeze it sideways like the tall hand-lettering on the bottle
  ctx.font = `${lh * 1.12}px "Sacramento", cursive`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const tw = ctx.measureText(text).width || 1;
  ctx.save(); ctx.translate(0, y0 - lh * 0.24); ctx.scale(Math.min(1, (bw * 0.96) / tw), 1); ctx.fillText(text, 0, 0); ctx.restore();
}

function colourBottle(ctx, h, w, color, deep, pitch, lw, withLabel) {
  const hw = w / 2, rib = pitch * 1.5;
  // silver neck + bulb: knurl rings, heavier towards the rim and under the bulge
  ctx.save();
  knobPath(ctx, h, w); ctx.fillStyle = SILVER; ctx.fill(); ctx.clip();
  lineScreen(ctx, -hw, -1.01 * h, w, 0.25 * h, {
    pitch: pitch * 0.72, step: 2, seed: 7, max: 0.8, angle: Math.PI / 2, wobble: pitch * 0.08, color: '#2a2627',
    tone: (px, py) => {
      const v = -py / h, u = Math.abs(px) / (0.43 * w), low = Math.max(0, 1 - Math.abs(v - 0.9) / 0.055);
      return v < 0.8 ? 0 : 0.03 + 0.55 * u * u * u + 0.32 * low * (0.35 + u);
    },
  });
  ctx.fillStyle = PAL.ink; ctx.fillRect(-0.055 * w, -0.992 * h, 0.11 * w, 0.118 * h);
  ctx.fillStyle = SILVER; ctx.fillRect(-0.012 * w, -0.975 * h, 0.024 * w, 0.085 * h);
  ctx.restore();
  knobPath(ctx, h, w); ctx.lineWidth = lw; ctx.strokeStyle = PAL.ink; ctx.stroke();

  // the band is a recess between the two cups, so it sits behind their rounded lips
  const [b0, b1] = BAND;
  ctx.fillStyle = PAL.ink; ctx.fillRect(-hw * 0.95, -(b1 + 0.02) * h, w * 0.95, (b1 - b0 + 0.04) * h);
  for (const [y0, y1, k0, k1, r0, r1] of [[0, -b0 * h, 0.86, 1, 0.2, 0.07], [-b1 * h, -SHOULDER * h, 1, 0.86, 0.07, 0.2]]) {
    ctx.save();
    const xa = cup(ctx, y0, y1, k0 * hw, k1 * hw, r0 * w, r1 * w, rib);
    ctx.fillStyle = color; ctx.fill(); ctx.clip();
    // ribs only show where the glass turns away: a soft band in the deep hue, black ticks at the very edge
    const u = (px, py) => Math.abs(px) / xa(py), box = [-hw * 1.1, y1, w * 1.1, y0 - y1];
    lineScreen(ctx, ...box, { pitch: pitch * 1.05, step: 2, seed: 4, angle: Math.PI / 2, color: deep, max: 0.62, wobble: pitch * 0.08, tone: (px, py) => 0.72 * u(px, py) ** 5 });
    lineScreen(ctx, ...box, { pitch: pitch * 1.05, step: 2, seed: 4, angle: Math.PI / 2, max: 0.7, wobble: pitch * 0.08, tone: (px, py) => (px < 0 ? 5 : 3.2) * (u(px, py) - 0.82) });
    ctx.restore();
    cup(ctx, y0, y1, k0 * hw, k1 * hw, r0 * w, r1 * w, rib); ctx.lineWidth = lw * 0.8; ctx.strokeStyle = PAL.ink; ctx.stroke();
  }
  label(ctx, w * 0.95, -b0 * h, -b1 * h, withLabel && 'Santoni Spirits');
}

function glassBottle(ctx, h, w, pitch, lw, q, withLabel) {
  const hw = w / 2, rings = { pitch: pitch * 0.72, step: 3, angle: Math.PI / 2, wobble: pitch * 0.1 };
  ctx.save();
  corkPath(ctx, h, w); ctx.fillStyle = SILVER; ctx.fill(); ctx.clip();
  lineScreen(ctx, -hw, -1.01 * h, w, 0.2 * h, { ...rings, seed: 7, max: 0.8, tone: px => { const u = Math.abs(px) / (0.3 * w); return 0.14 + 0.5 * u * u; } });
  ctx.restore();
  corkPath(ctx, h, w); ctx.lineWidth = lw; ctx.strokeStyle = PAL.ink; ctx.stroke();

  ctx.save();
  bodyPath(ctx, h, w); ctx.fillStyle = SILVER; ctx.fill(); ctx.clip();
  // engraving rings run round the bottle, on the glass and through the liquid alike
  const tone = (px, py) => { const u = Math.abs(px) / hw; return 0.2 + 0.34 * u * u + 0.1 * Math.sin(py * 0.05 + px * 0.2); };
  lineScreen(ctx, -hw, -BODY * h, w, BODY * h, { ...rings, seed: 3, max: 0.6, color: '#3a3536', tone });
  if (q) {
    ctx.save();
    ctx.translate(0, -q.level * BODY * h); ctx.rotate(-(q.tilt || 0));
    ctx.beginPath(); ctx.rect(-2 * h, 0, 4 * h, 2 * h);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-2 * h, -Math.max(1, h * 0.004), 4 * h, Math.max(1, h * 0.004));
    ctx.restore();
    ctx.clip();
    ctx.fillStyle = q.color; ctx.fillRect(-hw, -BODY * h, w, BODY * h);
    lineScreen(ctx, -hw, -BODY * h, w, BODY * h, { ...rings, pitch: pitch * 0.8, seed: 5, max: 0.6, color: q.deep, tone: (px, py) => tone(px, py) * 0.85 });
  }
  ctx.restore();
  bodyPath(ctx, h, w); ctx.lineWidth = lw; ctx.strokeStyle = PAL.ink; ctx.stroke();

  if (withLabel) {
    const y0 = -0.37 * h, y1 = -0.502 * h;
    ctx.fillStyle = PAL.ink; ctx.fillRect(-hw * 1.02, y1, w * 1.02, y0 - y1);
    label(ctx, w, y0 - (y0 - y1) * 0.12, y1 + (y0 - y1) * 0.1, 'Santoni Spirits');
  }
}

/**
 * Draw a bottle `h` tall with its base centre at (x, y).
 * opts: deep (rib/line colour), wr (width ÷ height, default 0.2), rot (radians), pitch,
 *       glass (true = clear engraved glass; pair with `liquid`),
 *       liquid {color, deep, level 0..1 of the body, tilt (world rotation of the bottle, so the surface stays level)},
 *       label (default true)
 */
export function drawBottle(ctx, x, y, h, color, o = {}) {
  const w = h * (o.wr || 0.2), pitch = o.pitch || Math.max(2.4, h * 0.0095), lw = Math.max(0.8, h * 0.0035);
  ctx.save();
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  if (o.glass) glassBottle(ctx, h, w, pitch, lw, o.liquid, o.label !== false);
  else colourBottle(ctx, h, w, color, o.deep || PAL.ink, pitch, lw, o.label !== false);
  ctx.restore();
}

/** Baked upright bottle, anchored at the base centre. */
export function bottleSprite(h, color, o = {}) {
  const w = h * 0.36, H = h * 1.04;
  return sprite(w, H, w / 2, h * 1.02, ctx => drawBottle(ctx, w / 2, h * 1.02, h, color, o));
}

/** Lab hook: (h, opts) => sprite of the line-up bottle; opts.color picks the flavour colour. */
export const bottleFig = (h, o = {}) => bottleSprite(h, o.color || PAL.green, { wr: 0.236, ...o });
