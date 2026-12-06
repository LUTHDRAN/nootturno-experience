// Engraved close-up of the saint's calm brown eyes (hall inset): traced ink shapes over a line-shaded face.
import { PAL, clamp, mk } from '../core/nx.js';
import { brush, lineScreen, toneOf } from '../core/ink.js';
import { EYE_INK } from './hall-eyes-data.js';

// Everything below is in px of the 1408-px-wide trace; drawEyes scales it to the panel width.
const IRIS = [[218, 146, 83, 215, 128, 33], [1072, 258, 100, 1069, 245, 39]]; // cx, cy, r, pupil cx, cy, r
const OPEN = [ // eye openings (edges tucked under the lash bands): keeps face lines off the eyeballs
  [[96, 120], [128, 75], [175, 62], [240, 70], [300, 95], [350, 120], [400, 148], [432, 185], [385, 212], [325, 212], [280, 216], [215, 226], [165, 216], [122, 196], [100, 165]],
  [[925, 270], [945, 235], [990, 205], [1060, 195], [1130, 200], [1184, 213], [1229, 228], [1279, 248], [1319, 273], [1349, 303], [1366, 338], [1304, 366], [1229, 374], [1154, 370], [1100, 365], [1040, 352], [990, 330], [950, 305]],
];
// face lines reach down to this y at each x: a strip along the top, deep over the nose bridge and the right lid
const LIMIT = [[0, 42], [110, 70], [280, 112], [420, 268], [505, 282], [650, 220], [755, 200], [845, 220], [900, 282], [1365, 282], [1408, 240]];
const STROKES = [ // [width, ...points]: thin lid lines of the right eye, then nicks
  [9, [1184, 215], [1229, 230], [1279, 250], [1319, 275], [1349, 305], [1366, 338]],
  [8, [1368, 342], [1304, 366], [1229, 374], [1154, 371], [1118, 372]], [7, [1362, 334], [1380, 348], [1394, 360]],
  [5, [78, 144], [88, 148], [97, 151]], [6, [74, 192], [84, 182], [92, 200]], [5, [44, 209], [49, 203], [53, 198]],
  [6, [10, 250], [14, 245], [19, 239]], [5, [100, 250], [102, 260], [105, 270]], [8, [287, 285], [292, 293], [299, 302]],
  [11, [506, 314], [497, 358], [483, 400]], [5, [497, 343], [510, 350]], [6, [493, 160], [496, 168]], [5, [552, 145], [556, 165]],
  [13, [690, 350], [686, 398], [692, 442]], [8, [701, 372], [699, 405], [703, 428]], [5, [670, 286], [690, 291]], [5, [665, 475], [675, 500]],
  [4, [1074, 445], [1120, 456], [1169, 457]], [6, [1324, 406], [1345, 392], [1361, 400], [1384, 412]], [3, [1279, 440], [1289, 455]],
  ...[178, 189, 200, 211, 222, 233, 244].map((x, i) => [3, [x, 290 + (i % 3)], [x + 1, 301 + (i % 2) * 3]]),
  ...[192, 204, 216].map((x, i) => [3, [x, 342 + i * 3], [x + 2, 354 + i * 3]]),
  ...[1016, 1024, 1033, 1041, 1049].map((x, i) => [3, [x, 416 + i], [x + 1, 428 + (i % 2) * 3]]),
];

/** Calm eyes on an engraved face, drawn across (0,0,w,h). opts: iris (colour), pitch (face line pitch px). */
export function drawEyes(ctx, w, h, o = {}) {
  const k = w / 1408, pitch = o.pitch || Math.max(3, w * 0.0071);
  const poly = pts => { ctx.moveTo(pts[0][0] * k, pts[0][1] * k); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * k, pts[i][1] * k); ctx.closePath(); };
  const limit = x => {
    let i = 1; while (i < LIMIT.length - 1 && LIMIT[i][0] < x) i++;
    const [x0, y0] = LIMIT[i - 1], [x1, y1] = LIMIT[i], t = clamp((x - x0) / (x1 - x0));
    return y0 + (y1 - y0) * t * t * (3 - 2 * t);
  };
  const screen = { pitch, step: 2, seed: 8, wobble: pitch * 0.1, color: '#4d4745' };
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  lineScreen(ctx, 0, 0, w, h, { ...screen, tone: (x, y) => { const l = limit(x / k); return 0.25 * clamp((l - y / k) / (40 + l * 0.3)); } });
  ctx.fillStyle = '#fff'; ctx.beginPath(); OPEN.forEach(poly); ctx.fill();
  IRIS.forEach(([cx, cy, r, px, py, pr], i) => {
    ctx.save(); ctx.beginPath(); poly(OPEN[i]); ctx.clip();
    ctx.beginPath(); ctx.arc(cx * k, cy * k, r * k, 0, 6.2832); ctx.fillStyle = o.iris || '#cba56a'; ctx.fill();
    ctx.save(); ctx.clip();
    lineScreen(ctx, (cx - r) * k, (cy - r) * k, 2 * r * k, 2 * r * k, { pitch: pitch * 0.82, step: 2, seed: 4 + i, wobble: 0.3, color: '#a37f49', tone: () => 0.46 });
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx * k, cy * k, r * k, 0, 6.2832); ctx.lineWidth = 7 * k; ctx.strokeStyle = PAL.ink; ctx.stroke();
    ctx.beginPath(); ctx.arc(px * k, py * k, pr * k, 0, 6.2832); ctx.fillStyle = PAL.ink; ctx.fill();
    ctx.restore();
  });
  const ink = c => {
    c.fillStyle = PAL.ink; c.beginPath();
    for (const loop of EYE_INK) { c.moveTo(loop[0][0] * w, loop[0][1] * w); for (let i = 1; i < loop.length; i++) c.lineTo(loop[i][0] * w, loop[i][1] * w); c.closePath(); }
    c.fill('evenodd');
    for (const [sw, ...pts] of STROKES) brush(c, pts.map(([x, y]) => [x * k, y * k]), { w: sw * k, profile: t => 0.45 + 0.55 * Math.sin(Math.PI * t) ** 0.5 });
  };
  ink(ctx);
  // the same screen run over a blurred copy frays every ink edge into engraved comb teeth
  const t = mk(w, h, 1); t.ctx.filter = `blur(${pitch * 0.55}px)`; ink(t.ctx);
  const soft = toneOf(t);
  lineScreen(ctx, 0, 0, w, h, { ...screen, color: PAL.ink, tone: (x, y) => soft(x, y) * 1.3 });
}
