// "THE NOOTTURNO EXPERIENCE" logotype: interlocked OO, joined TT and a swash C cradling a small E.
import { brush } from '../core/ink.js';

const font = (px, w = 900) => `${w} ${px}px "Cinzel", "Times New Roman", serif`;
const S = 100;        // layout font size
const RATIO = 6.15;   // width of "NOOTTURNO" ÷ cap height in the reference
const L2 = 0.872;     // "EXPERIENCE" is this fraction of the first line's width
const THE = 0.235, THE_GAP = 0.2, LEAD = 1.045, DROP = 0.26;

/** Total logotype height for a given "NOOTTURNO" width. */
export const titleHeight = width => (width / RATIO) * (THE + THE_GAP + 1 + LEAD + DROP);

/**
 * Draw the logotype centred on `cx`, with the top of "THE" at `top` and "NOOTTURNO" `width` px wide.
 * Returns the total height drawn.
 */
export function drawTitle(ctx, cx, top, width, color = '#fff') {
  ctx.save();
  ctx.font = font(S);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  const mw = ch => ctx.measureText(ch).width;
  const cap = ctx.measureText('E').actualBoundingBoxAscent || 0.7 * S;
  const line = spec => {
    const out = []; let x = 0;
    for (const [ch, adv = 1] of spec) { out.push({ ch, x }); x += mw(ch) * adv; }
    return { glyphs: out, w: x };
  };
  const l1 = line([['N', 0.97], ['O', 0.6], ['O', 0.97], ['T', 0.74], ['T', 0.96], ['U'], ['R', 0.98], ['N'], ['O']]);
  const l2 = line([['E'], ['X'], ['P'], ['E'], ['R'], ['I'], ['E'], ['N', 1.03]]);
  const cW = mw('C') * 1.2, l2w = l2.w + cW * 0.97;

  const k = width / RATIO / cap;                  // vertical scale: layout units -> px
  const kx1 = width / l1.w, kx2 = (width * L2) / l2w;
  const y1 = (THE + THE_GAP + 1) * cap, y2 = y1 + LEAD * cap;
  ctx.translate(cx, top);

  ctx.save(); ctx.scale(kx1 * 1.05, k);
  ctx.font = font(S * THE); ctx.textAlign = 'center';
  ctx.fillText('THE', 0, THE * cap);
  ctx.restore();

  ctx.save(); ctx.scale(kx1, k);
  for (const g of l1.glyphs) ctx.fillText(g.ch, g.x - l1.w / 2, y1);
  ctx.restore();

  ctx.save(); ctx.scale(kx2, k);
  const x2 = -l2w / 2;
  for (const g of l2.glyphs) ctx.fillText(g.ch, x2 + g.x, y2);
  // swash C, drawn larger so it drops below the baseline, with the small E tucked inside
  const cx0 = x2 + l2.w;
  ctx.font = font(S * 1.2);
  ctx.fillText('C', cx0, y2 + cap * 0.2);
  ctx.font = font(S * 0.58);
  const ex = cx0 + cW * 0.6, ey = y2 - cap * 0.2, ew = mw('E');
  ctx.fillText('E', ex, ey);
  brush(ctx, [
    [cx0 + cW * 0.4, y2 + cap * 0.2], [cx0 + cW * 0.72, y2 + cap * 0.205], [cx0 + cW * 0.98, y2 + cap * 0.12],
    [cx0 + cW * 1.13, y2 - cap * 0.03], [cx0 + cW * 1.17, y2 - cap * 0.12],
  ], { w: cap * 0.075, color, profile: t => Math.pow(1 - t, 0.55) });
  ctx.restore();
  ctx.restore();
  return titleHeight(width);
}
