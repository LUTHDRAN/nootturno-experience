// Pedestal scene art: the white drum with its slab and three bottles, and the contour-hatched dunes.
import { PAL } from '../core/nx.js';
import { sprite, spline, brush, rng, vnoise, fbm } from '../core/ink.js';

const LINE = '#3a3432', SILVER = '#e4e1da';

function poly(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }

// bottle silhouettes as half profiles [half-width / (bw/2), height / bh], mirrored about the axis
const BODY = [[0.3, 0.79], [0.62, 0.765], [0.9, 0.69], [1, 0.56], [0.97, 0.44], [0.87, 0.375], [0.97, 0.31], [1, 0.2], [0.96, 0.08], [0.86, 0.015], [0.7, 0]];
const STOPPER = [[0.26, 0.775], [0.27, 0.825], [0.62, 0.865], [0.86, 0.925], [0.8, 0.985], [0.55, 1], [0.3, 0.995], [0.14, 0.975]];

function bottle(c, x, y, bh, color, lw) {
  const bw = bh * 0.215;
  const shape = (prof, seg) => {
    const R = spline(prof.map(([k, t]) => [k * bw / 2, -t * bh]), seg);
    c.beginPath(); R.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
    for (let i = R.length - 1; i >= 0; i--) c.lineTo(-R[i][0], R[i][1]);
    c.closePath();
  };
  c.save(); c.translate(x, y); c.lineWidth = lw; c.strokeStyle = PAL.ink; c.lineJoin = 'round';
  // silver stopper: two prongs flaring from a short neck, split down the middle
  shape(STOPPER, 5); c.fillStyle = SILVER; c.fill(); c.stroke();
  c.fillStyle = PAL.ink; c.fillRect(-lw * 0.6, -bh * 0.975, lw * 1.2, bh * 0.115);
  // body: two swelling halves pinched by a black band
  shape(BODY, 6); c.fillStyle = color; c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-bw * 0.3, -bh * 0.66, bw * 0.1, bh * 0.2);
  c.fillStyle = PAL.ink; c.fillRect(-bw * 0.47, -bh * 0.398, bw * 0.94, bh * 0.046);
  c.restore();
}

/**
 * Pedestal sized against a figure `h` px tall: a drum 0.27 h wide and 0.32 h high carrying a square
 * block and a thin slab, both seen corner-on, and three bottles. Anchor = centre of the drum's foot.
 */
export function pedestal(h) {
  const W = h * 0.56, H = h * 0.73, ax = h * 0.27, ay = h * 0.69;
  return sprite(W, H, ax, ay, c => {
    const X = x => ax + x * h, Y = y => ay + y * h, P = a => a.map(([x, y]) => [X(x), Y(y)]);
    const lw = Math.max(0.8, h * 0.004), r = rng(5), rx = 0.134, ry = 0.022, top = -0.322;
    c.lineJoin = 'round';
    // cast shadow on the sand, towards the saint, and a few strokes of it on the far side
    c.fillStyle = PAL.ink; c.beginPath(); c.ellipse(X(-0.115), Y(0.004), h * 0.066, h * 0.019, 0, 0, 6.283); c.fill();
    c.strokeStyle = '#8d8680'; c.lineWidth = lw * 0.7; c.beginPath();
    for (let i = 0; i < 6; i++) { const yy = Y(-0.02 + i * 0.007); c.moveTo(X(rx - 0.01), yy); c.lineTo(X(rx + 0.02 + 0.035 * r()), yy); }
    c.stroke();

    // drum: contour rings flatten towards eye level; the left quarter is solid shadow whose ragged
    // edge is made of the rings' thick ends
    const drum = () => { c.beginPath(); c.moveTo(X(-rx), Y(top)); c.lineTo(X(-rx), Y(0)); c.ellipse(X(0), Y(0), rx * h, ry * h, 0, Math.PI, 0, true); c.lineTo(X(rx), Y(top)); c.closePath(); };
    drum(); c.fillStyle = PAL.white; c.fill();
    c.save(); c.clip();
    const step = h * 0.0066;
    for (let y = top * h; y < ry * h; y += step) {
      const cy = ay + y, e = ry * h * (0.3 + 0.7 * (1 - y / (top * h)));
      const edge = -0.08 + 0.02 * r(), th0 = Math.acos(edge / rx);
      c.fillStyle = PAL.ink;
      c.beginPath(); c.ellipse(X(0), cy, rx * h, e, 0, Math.PI, th0, true); c.ellipse(X(0), cy + step + 0.6, rx * h, e, 0, th0, Math.PI, false); c.closePath(); c.fill();
      const far = r() < 0.22 ? rx : edge + (rx - edge) * (0.12 + 0.62 * r() * r()), th1 = Math.acos(Math.min(1, far / rx));
      const pts = Array.from({ length: 14 }, (_, i) => { const th = th0 + (th1 - th0) * i / 13; return [X(0) + Math.cos(th) * rx * h, cy + Math.sin(th) * e]; });
      brush(c, pts, { w: step * (0.5 + 0.5 * r()), color: LINE, raw: true, profile: t => 0.16 + 0.84 * Math.pow(1 - t, 2.2) });
      if (r() < 0.7) { c.beginPath(); c.ellipse(X(0), cy, rx * h, e, 0, th1, Math.acos(Math.min(1, (far + (rx - far) * r()) / rx)), true); c.lineWidth = lw * 0.45; c.strokeStyle = '#a9a39c'; c.stroke(); }
    }
    c.restore();
    drum(); c.lineWidth = lw * 0.8; c.strokeStyle = PAL.ink; c.stroke();
    c.beginPath(); c.ellipse(X(0), Y(0), rx * h, ry * h, 0, Math.PI * 0.86, Math.PI * 0.1, true); c.lineWidth = lw * 1.8; c.stroke();

    // block and slab, seen corner-on: left faces in shadow, right faces lit and hatched
    const box = (l, f, rgt, bk, y0, y1, hatch) => {
      c.lineWidth = lw; c.strokeStyle = PAL.ink;
      c.fillStyle = PAL.ink; poly(c, P([[l[0], l[1] + y0], [f[0], f[1] + y0], [f[0], f[1] + y1], [l[0], l[1] + y1]])); c.fill(); c.stroke();
      const face = P([[f[0], f[1] + y0], [rgt[0], rgt[1] + y0], [rgt[0], rgt[1] + y1], [f[0], f[1] + y1]]);
      c.fillStyle = PAL.white; poly(c, face); c.fill();
      c.save(); c.clip();
      for (let i = 1; i < hatch; i++) {
        const k = i / hatch, yy = y0 + (y1 - y0) * k, len = 0.2 + 0.7 * r() * r();
        brush(c, P([[f[0], f[1] + yy], [f[0] + (rgt[0] - f[0]) * len, f[1] + yy + (rgt[1] - f[1]) * len]]),
          { w: h * 0.0045, color: LINE, raw: true, profile: t => 0.15 + 0.85 * (1 - t) });
      }
      c.restore(); poly(c, face); c.stroke();
      if (bk) { c.fillStyle = PAL.white; poly(c, P([[l[0], l[1] + y0], [bk[0], bk[1] + y0], [rgt[0], rgt[1] + y0], [f[0], f[1] + y0]])); c.fill(); c.stroke(); }
    };
    box([-0.139, -0.006], [-0.073, 0], [0.181, -0.011], null, -0.4, -0.322, 11);
    // the slab's shadow along the top of the block's lit face
    c.fillStyle = PAL.ink; poly(c, P([[-0.073, -0.39], [0.181, -0.408], [0.181, -0.401], [-0.02, -0.368], [-0.073, -0.366]])); c.fill();
    box([-0.2335, -0.04], [-0.026, 0], [0.237, -0.035], [0.03, -0.055], -0.393, -0.379, 0);

    [PAL.blue, PAL.green, PAL.lemon].forEach((col, i) => bottle(c, X(-0.073 + i * 0.0635), Y(-0.433 - i * 0.0025), h * 0.216, col, lw));
  });
}

// crest of the dunes: [x as fraction of the width, height above the feet line in vw]
const CREST = [[-0.05, 20.75], [0, 20.15], [0.06, 18.95], [0.13, 17.75], [0.2, 17.45], [0.3, 16.55], [0.4, 15.3], [0.5, 13.4], [0.58, 12], [0.66, 12.1], [0.74, 10.05], [0.82, 8.5], [0.9, 7.1], [1, 6.2], [1.05, 6]];

/**
 * White dunes across a w-px-wide canvas: everything below the undulating crest is filled, then
 * hatched with fine contour lines that fade in and out. feetY = canvas y of the ground line the
 * figures stand on, vw = px per vw. Returns the crest sampler (x px -> y px).
 */
export function dunes(c, w, hC, feetY, vw) {
  const pts = spline(CREST.map(([u, e]) => [u * w, feetY - e * vw]), 14);
  const ridge = x => {
    let i = Math.min(pts.length - 2, Math.max(0, Math.floor((x / w + 0.05) / 1.1 * (pts.length - 1))));
    while (i > 0 && pts[i][0] > x) i--;
    while (i < pts.length - 2 && pts[i + 1][0] < x) i++;
    const a = pts[i], b = pts[i + 1];
    return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1);
  };
  const ripple = x => (vnoise(x / vw * 0.55, 3.3) - 0.5) * 0.7 * vw + (vnoise(x / vw * 1.6, 9.1) - 0.5) * 0.1 * vw;
  const crest = x => ridge(x) + ripple(x);
  const dx = Math.max(2, vw * 0.3);
  c.beginPath(); c.moveTo(0, hC);
  for (let x = 0; x <= w + dx; x += dx) c.lineTo(x, crest(x));
  c.lineTo(w, hC); c.closePath();
  c.fillStyle = PAL.white; c.fill();

  // contour hatching: one dense field on the left dune (darkest low on its right), a faint band
  // under the right crest and a few strokes behind the pedestal. The lines shed the crest's ripple
  // with depth and keep an even spacing; coherent noise frays the fields' edges.
  c.strokeStyle = '#5d5652'; c.lineCap = c.lineJoin = 'round';
  const gap = Math.max(2.2, vw * 0.2), n = Math.ceil(11 * vw / gap), cl = v => Math.max(0, Math.min(1, v));
  const tiers = [new Path2D(), new Path2D(), new Path2D()];
  for (let j = 0; j < n; j++) {
    const d = (j + 0.4) * gap, dv = d / vw, keep = 1 - cl(dv / 3.5) * 0.8;
    let was = -1, px = 0, py = 0;
    for (let x = 0; x <= w + dx; x += dx) {
      const u = x / w, y = ridge(x) + ripple(x) * keep + d * (0.9 + 0.3 * vnoise(u * 2.3, 0.5));
      const left = cl((0.21 - u) / 0.06) * cl((9.4 - 5 * Math.abs(u - 0.1) - dv) / 1.8) * (0.5 + 0.38 * cl(1 - ((u - 0.145) / 0.07) ** 2 - ((dv - 6.2) / 3) ** 2) + 0.25 * cl(1 - u / 0.05));
      const right = 0.6 * cl((u - 0.66) / 0.06) * cl((0.97 - u) / 0.12) * cl(1 - dv / 3.4), back = 0.52 * cl(1 - ((u - 0.56) / 0.03) ** 2 - ((dv - 1.2) / 1.3) ** 2);
      const st = Math.max(left, right, back) * 1.5 - 0.7 * fbm(u * 9 + 3, dv * 0.5, 3);
      const k = st > 0 && y < hC ? Math.min(2, (st * 3.4) | 0) : -1;
      if (k >= 0) { if (k !== was) tiers[k].moveTo(was < 0 ? x : px, was < 0 ? y : py); tiers[k].lineTo(x, y); }
      was = k; px = x; py = y;
    }
  }
  tiers.forEach((t, k) => { c.lineWidth = Math.max(0.5, vw * (0.032 + 0.016 * k)); c.stroke(t); });
  // crest outline, broken
  c.beginPath();
  for (let x = 0, on = false; x <= w; x += dx) {
    if (vnoise(x / vw * 0.2, 5.5) > 0.32) { if (on) c.lineTo(x, crest(x)); else { c.moveTo(x, crest(x)); on = true; } } else on = false;
  }
  c.lineWidth = Math.max(0.7, vw * 0.06); c.stroke();
  return crest;
}
