// The saint from behind in the striped poncho (hall walk-in), traced pose data for figure.js.
// Unit = the stretch visible in the hall (crown to where the frame cuts him); the robe runs on below y = 0.
import { mk } from '../core/nx.js';
import { lineScreen, toneOf, spline } from '../core/ink.js';
import { figure } from './figure.js';

const ROBE = [[-0.228,-0.242],[0.165,-0.232],[0.163,-0.122],[0.160,0.000],[0.157,0.278],[-0.247,0.278],[-0.243,-0.020],[-0.233,-0.170]];
const PONCHO = [[-0.070,-0.754],[-0.055,-0.796],[-0.010,-0.800],[0.035,-0.796],[0.052,-0.754],[0.095,-0.747],[0.140,-0.732],[0.185,-0.702],[0.225,-0.667],[0.240,-0.642],[0.244,-0.582],[0.250,-0.502],[0.264,-0.422],[0.282,-0.342],[0.294,-0.287],[0.290,-0.260],[0.262,-0.232],[0.236,-0.214],[0.218,-0.186],[0.210,-0.160],[0.207,-0.125],[0.170,-0.122],[0.166,-0.170],[0.130,-0.197],[0.060,-0.229],[-0.040,-0.238],[-0.140,-0.238],[-0.205,-0.222],[-0.228,-0.192],[-0.234,-0.125],[-0.280,-0.125],[-0.300,-0.162],[-0.310,-0.220],[-0.307,-0.282],[-0.295,-0.382],[-0.285,-0.462],[-0.278,-0.552],[-0.274,-0.602],[-0.268,-0.642],[-0.240,-0.677],[-0.190,-0.722],[-0.140,-0.750],[-0.100,-0.756]];
const HAIR = [[-0.020,-0.997],[0.032,-0.992],[0.062,-0.967],[0.080,-0.922],[0.087,-0.857],[0.092,-0.807],[0.094,-0.750],[0.062,-0.742],[0.040,-0.760],[0.032,-0.784],[-0.010,-0.790],[-0.048,-0.782],[-0.055,-0.754],[-0.080,-0.740],[-0.112,-0.750],[-0.100,-0.782],[-0.093,-0.822],[-0.088,-0.872],[-0.086,-0.912],[-0.078,-0.952],[-0.056,-0.984]];
const HAND = [[0.238,-0.222],[0.252,-0.219],[0.257,-0.192],[0.256,-0.150],[0.250,-0.122],[0.239,-0.111],[0.225,-0.116],[0.213,-0.130],[0.208,-0.160],[0.216,-0.186],[0.232,-0.212]];
const BANDS = [
  [[-0.310,-0.216],[-0.255,-0.257],[-0.200,-0.294],[-0.090,-0.307],[0.060,-0.302],[0.110,-0.277],[0.160,-0.250],[0.210,-0.220],[0.256,-0.192]],
  [[-0.298,-0.170],[-0.240,-0.220],[-0.210,-0.242],[-0.140,-0.259],[-0.040,-0.261],[0.060,-0.252],[0.110,-0.230],[0.160,-0.205],[0.210,-0.175],[0.244,-0.152]],
];
// soft darkening: [path, width, strength] — under the poncho's hem, down both sleeves, inside the left cuff
const FOLDS = [
  [[[-0.228, -0.218], [-0.14, -0.222], [-0.04, -0.222], [0.06, -0.214], [0.13, -0.182], [0.164, -0.152]], 0.03, 0.22],
  [[[0.208, -0.65], [0.216, -0.502], [0.238, -0.322]], 0.035, 0.1],
  [[[-0.242, -0.66], [-0.252, -0.502], [-0.27, -0.322]], 0.035, 0.1],
  [[[-0.285, -0.2], [-0.27, -0.15], [-0.24, -0.13]], 0.05, 0.16],
];

const NAPE = [-0.84, -0.852, -0.846, -0.856, -0.85, -0.857, -0.852, -0.844, -0.832];
const pale = (x0, y0, x1, y1, w = 0.006) => ({ ink: [[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2], [x1, y1]], w, color: 'pale' });
const strand = (x0, y0, x1, y1) => ({ ink: [[x0, y0], [x1, y1]], w: 0.007, color: 'hair' });

const BOX = [-0.34, -1.02, 0.32, 0.28];
const CLOTH = { box: BOX, layers: [{ fill: 'robe', pts: ROBE, seg: 2, line: 0.6 }, { fill: 'robe', pts: PONCHO, line: 0.6 }] };
const TOP = {
  box: BOX,
  layers: [
    { ink: [[-0.035, -0.752], [-0.034, -0.72]], w: 0.006, color: 'shade' },
    { fill: 'skin', pts: HAND, line: 0.7 },
    { ink: [[0.227, -0.138], [0.228, -0.117]], w: 0.003 }, { ink: [[0.236, -0.138], [0.238, -0.114]], w: 0.003 },
    { ink: [[0.245, -0.142], [0.247, -0.122]], w: 0.003 },
    { fill: 'hair', pts: HAIR, line: 0 },
    strand(-0.104, -0.76, -0.109, -0.732), strand(-0.088, -0.75, -0.087, -0.726),
    strand(0.072, -0.75, 0.073, -0.726), strand(0.086, -0.758, 0.09, -0.734),
    ...NAPE.map((y, i) => pale(-0.046 + i * 0.0095, y, -0.046 + i * 0.0095 + (i % 2 ? 0.001 : -0.001), -0.786, 0.0062)),
    pale(-0.033, -0.972, -0.031, -0.922, 0.004), pale(-0.01, -0.915, -0.009, -0.872, 0.004), pale(0.042, -0.975, 0.044, -0.915, 0.0045),
    pale(0.055, -0.918, 0.056, -0.885, 0.0035), pale(-0.07, -0.89, -0.068, -0.82, 0.0045), pale(-0.077, -0.872, -0.077, -0.842, 0.003),
  ],
};

/**
 * Back view in the tan striped poncho, cut below the hem band. h = px per unit (crown to the cut).
 * opts: pal (palette overrides for figure.js), pitch (stripe pitch px)
 */
export function saintPoncho(h, o = {}) {
  const pal = { robe: '#dcc37d', shade: '#2a1f0c', ...o.pal }, pitch = o.pitch || h * 0.0115;
  const spr = figure(h, CLOTH, pal), top = figure(h, TOP, pal);
  const ctx = spr.c.getContext('2d'), k = spr.c.width / spr.w;
  const t = mk(spr.w, spr.h, 0.5), tc = t.ctx;
  const line = (c, pts, w, style, blur) => {
    const q = spline(pts.map(([x, y]) => [spr.ax + x * h, spr.ay + y * h]), 6);
    c.filter = blur ? `blur(${w * h * 0.3}px)` : 'none'; c.lineWidth = w * h; c.strokeStyle = style; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); q.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  };
  tc.fillStyle = 'rgba(0,0,0,0.34)'; tc.fillRect(0, 0, spr.w, spr.h);
  for (const [pts, w, a] of FOLDS) line(tc, pts, w, `rgba(0,0,0,${a})`, true);
  for (const b of BANDS) line(tc, b, 0.017, 'rgba(0,0,0,0.7)');
  // figure.js shading always uses the wavy screen; the hall cloth needs near-straight stripes and solid
  // bands, so both are laid here, over the cloth pixels only, before hair and hand go on top.
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = 0.6; for (const b of BANDS) line(ctx, b, 0.017, pal.shade); ctx.globalAlpha = 1;
  lineScreen(ctx, 0, 0, spr.w, spr.h, { pitch, tone: toneOf(t), color: pal.shade, step: 2, wobble: pitch * 0.06, wobbleLen: h * 0.03, seed: 7, max: 0.9 });
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(top.c, 0, 0, spr.w, spr.h);
  return spr;
}
