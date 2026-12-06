// Round-window scene art: glitchy colonnade line-art, the sun disc, and the white ring with mullions.
import { PAL, mk } from '../core/nx.js';
import { lineScreen, rng, hash, fbm, vnoise } from '../core/ink.js';

const LINE = '#3b3533', HATCH = '#59514d';

/** Thin vertical stroke with random gaps and sideways jogs. */
function broken(c, r, x, y0, y1, lw, gap = 0.1) {
  const span = y1 - y0;
  let y = y0;
  c.beginPath();
  while (y < y1) {
    const e = Math.min(y1, y + (0.03 + r() * 0.28) * span);
    if (r() > gap) { c.moveTo(x, y); c.lineTo(x, e); }
    y = e + (r() < 0.3 ? r() * 0.025 * span : 0);
    if (r() < 0.3) x += (r() - 0.5) * lw * 3.5;
  }
  c.lineWidth = lw; c.stroke();
}

function hbroken(c, r, y, x0, x1, lw) {
  let x = x0;
  c.beginPath();
  while (x < x1) {
    const e = Math.min(x1, x + (0.04 + r() * 0.2) * (x1 - x0));
    if (r() > 0.22) { c.moveTo(x, y); c.lineTo(e, y + (r() - 0.5) * lw); }
    x = e + r() * 0.02 * (x1 - x0);
  }
  c.lineWidth = lw; c.stroke();
}

/**
 * Colonnade behind the window, P px wide and H px tall (H >= P; column bases sit at 0.72 P,
 * the tiled floor fills the rest). Returns a canvas.
 */
export function colonnade(P, H, dpr) {
  const m = mk(P, H, dpr), c = m.ctx, r = rng(21);
  const lw = Math.max(0.9, P / 900), baseY = 0.72 * P, pitch = Math.max(2.2, P * 0.0027);
  const cols = [];
  [[0.052, 0.098], [0.142, 0.062], [0.215, 0.066], [0.298, 0.056], [0.368, 0.055], [0.432, 0.048]].forEach(([x, w], k) => {
    const by = baseY - k * 0.011 * P;
    cols.push([x * P, w * P, by, -1, 0.03 + 0.25 * r()], [(1 - x) * P, w * P, by, 1, 0.03 + 0.25 * r()]);
  });
  cols.reverse();                                   // far (inner) columns first, near ones overlap them
  const colAt = x => { for (const q of cols) if (Math.abs(x - q[0]) < q[1] / 2) return q; return null; };
  // pale, round-topped ghost shafts standing in the dark upper haze
  const ghosts = [];
  for (let i = 0; i < 16; i++) ghosts.push([(0.06 + 0.88 * r()) * P, (0.012 + 0.022 * r()) * P, (0.03 + 0.16 * r()) * P]);

  c.fillStyle = PAL.white; c.fillRect(0, 0, P, H);
  c.strokeStyle = LINE;
  const yF = baseY + 0.035 * P, vy = baseY - 0.2 * P;
  hbroken(c, r, yF, 0, P, lw);
  for (let i = -9; i <= 9; i++) {
    const xb = 0.5 * P + i * 0.15 * P, k = (yF - vy) / (H - vy), xt = 0.5 * P + (xb - 0.5 * P) * k;
    c.beginPath();
    for (let s = 0; s < 7; s++) {
      if (r() < 0.25) continue;
      const a = s / 7, b = (s + 0.55 + 0.45 * r()) / 7;
      c.moveTo(xt + (xb - xt) * a, yF + (H - yF) * a); c.lineTo(xt + (xb - xt) * b, yF + (H - yF) * b);
    }
    c.lineWidth = lw; c.stroke();
  }
  for (let k = 1; k <= 6; k++) hbroken(c, r, yF + (H - yF) * Math.pow(k / 6.4, 1.7), 0, P, lw);


  // hatching: a dark haze hanging from the top (over shafts too), drips above the bases in the gaps
  const tone = (x, y) => {
    const u = x / P, li = Math.floor(x / pitch), j1 = hash(li * 1.7 + 3), j2 = hash(li * 2.9 + 11), q = colAt(x);
    for (const [gx, gw, gy] of ghosts) {
      const dx = Math.abs(x - gx);
      if (dx < gw && y > gy + gw - Math.sqrt(gw * gw - dx * dx) && y < gy + 0.3 * P) return 0;
    }
    let t = 0;
    const yT = q ? P * (q[4] + 0.1 * j1 * j1) : P * (0.24 + 0.3 * vnoise(u * 9, 1.3) + 0.13 * j1 * j1);
    if (y < yT) t = (q ? 0.56 : 0.74) * Math.min(1, (yT - y) / (0.035 * P) + 0.25);
    if (q) {
      const e = q[3] < 0 ? (x - q[0]) / q[1] + 0.5 : 0.5 - (x - q[0]) / q[1];   // 0 at the edge away from the sun
      const sh = e < 0.36 ? 0.36 * (1 - e / 0.36) : e > 0.8 ? 0.22 * (e - 0.8) / 0.2 : 0;
      if (sh) t = Math.max(t, sh * (0.3 + 0.7 * vnoise(x * 0.3, y / P * 7)));
      return t;
    }
    const yB = baseY - P * (0.02 + 0.32 * Math.pow(vnoise(u * 13, 7.7), 1.4) + 0.12 * j2 * j2);
    if (y > yB) t = Math.max(t, 0.78 * Math.min(1, (y - yB) / (0.03 * P) + 0.2));
    if (!t && vnoise(u * 34, y / P * 2.2 + 5) > 0.6) t = 0.2;
    return t * (0.75 + 0.25 * j1);
  };
  lineScreen(c, 0, 0, P, baseY + 0.04 * P, { pitch, tone, color: HATCH, wobble: pitch * 0.1, step: 2, min: 0.04, seed: 6 });

  // shafts: broken outlines and flutes; bases: astragal, bell-shaped flare, torus, plinth
  for (const [cx, w, by, side] of cols) {
    const x0 = cx - w / 2;
    c.strokeStyle = LINE;
    broken(c, r, x0, 0, by, lw * 1.2, 0.04); broken(c, r, x0 + w, 0, by, lw * 1.2, 0.04);
    const nf = 4 + ((w / P) * 50 | 0);
    for (let i = 1; i < nf; i++) {
      const a = r() * 0.25, b = 0.55 + r() * 0.45;
      c.strokeStyle = i % 2 ? '#7d756f' : LINE;
      broken(c, r, x0 + (i / nf) * w, a * by, b * by, lw * 0.8, 0.28);
    }
    c.strokeStyle = LINE; c.lineWidth = lw; c.fillStyle = PAL.white;
    const X = k => cx + k * w, Y = k => by + k * w;
    const parts = [
      () => c.roundRect(X(-0.56), by, 1.12 * w, 0.13 * w, 0.065 * w),
      () => {
        c.moveTo(X(-0.5), Y(0.13)); c.quadraticCurveTo(X(-0.52), Y(0.5), X(-0.74), Y(0.56)); c.lineTo(X(0.74), Y(0.56));
        c.quadraticCurveTo(X(0.52), Y(0.5), X(0.5), Y(0.13)); c.closePath();
      },
      () => c.roundRect(X(-0.78), Y(0.56), 1.56 * w, 0.2 * w, 0.1 * w),
      () => c.rect(X(-0.82), Y(0.76), 1.64 * w, 0.34 * w),
    ];
    for (const shape of parts) {
      c.beginPath(); shape(); c.fill(); c.stroke();
      c.save(); c.clip();
      lineScreen(c, X(-0.82), by, 1.64 * w, 1.1 * w, {
        pitch: pitch * 0.9, color: HATCH, step: 2, seed: 4,
        tone: x => ((side < 0 ? x - cx : cx - x) < -0.32 * w ? 0.6 : 0),
      });
      c.restore();
    }
  }

  // glitch: a few thin horizontal bands slip sideways
  for (let i = 0; i < 22; i++) {
    const y = (r() * H * dpr) | 0, hh = (2 + r() * 9) * dpr | 0, dx = ((r() - 0.5) * 9 * lw * dpr) | 0;
    const x = (r() * 0.7 * P * dpr) | 0, ww = ((0.08 + r() * 0.3) * P * dpr) | 0;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(m.c, x, y, ww, hh, x + dx, y, ww, hh);
    c.restore();
  }
  return m.c;
}

/** Sun disc texture, D px square (the caller clips it round). hot = the early vermilion state. */
export function sunDisc(D, hot, dpr) {
  const m = mk(D, D, dpr), c = m.ctx, R = D / 2, r = rng(hot ? 5 : 8);
  const g = c.createRadialGradient(R * 0.75, R * 0.55, 0, R, R, R * 1.15);
  if (hot) { g.addColorStop(0, '#f6731b'); g.addColorStop(0.6, '#f0521a'); g.addColorStop(1, '#ea3a14'); }
  else { g.addColorStop(0, '#ec1710'); g.addColorStop(0.7, PAL.red); g.addColorStop(1, '#dc0d0d'); }
  c.fillStyle = g; c.fillRect(0, 0, D, D);
  // mottling
  c.save();
  c.filter = `blur(${D * 0.022}px)`;
  c.fillStyle = hot ? 'rgba(206,58,12,.3)' : 'rgba(170,8,10,.2)';
  for (let i = 0; i < (hot ? 34 : 12); i++) {
    c.beginPath(); c.ellipse(r() * D, r() * D, (0.03 + r() * 0.09) * D, (0.02 + r() * 0.06) * D, r() * 3, 0, 6.283); c.fill();
  }
  c.restore();
  lineScreen(c, 0, 0, D, D, {
    pitch: D * 0.0078, color: hot ? '#b8370c' : '#b3090b', step: 2, seed: 9,
    tone: (x, y) => {
      const u = x / D, v = y / D, t = (fbm(u * 5 + 2, v * 3.6 + 5, 3) - 0.47) / 0.12;
      if (t <= 0) return 0;
      const k = Math.exp(-((u - 0.27) ** 2 + (v - 0.4) ** 2) / 0.016) + Math.exp(-((u - 0.8) ** 2 + (v - 0.33) ** 2) / 0.012);
      return Math.min(1, t) * Math.min(1, k * 1.3) * (hot ? 0.55 : 0.4);
    },
  });
  return m.c;
}

/** White ring + cross mullions with hairline outlines on a P px square; the disc hole stays clear. */
export function ringArt(c, P, cy, Ro, Ri, bar) {
  const lw = Math.max(1, P / 800), cx = P / 2;
  c.clearRect(0, 0, P, P);
  c.fillStyle = PAL.white; c.strokeStyle = LINE; c.lineWidth = lw;
  for (const [x, y, w, h] of [[cx - bar / 2, 0, bar, P], [0, cy - bar / 2, P, bar]]) {
    c.fillRect(x, y, w, h); c.strokeRect(x, y, w, h);
  }
  c.beginPath(); c.arc(cx, cy, Ro, 0, 6.2832); c.fill(); c.stroke();
  c.save(); c.globalCompositeOperation = 'destination-out';
  c.beginPath(); c.arc(cx, cy, Ri, 0, 6.2832); c.fill();
  c.restore();
  c.beginPath(); c.arc(cx, cy, Ri, 0, 6.2832); c.stroke();
  c.strokeRect(lw / 2, lw / 2, P - lw, P - lw);
}

/** Irregular vertical strips used to reveal the line-art from the top down. */
export function strips(P, seed = 7) {
  const r = rng(seed), out = [];
  for (let x = 0; x < P;) {
    const w = Math.max(2, Math.round((0.003 + 0.04 * Math.pow(r(), 2.4)) * P));
    const early = r() < 0.2;
    out.push({ x, w, early, d: early ? r() * 0.1 : r() * 0.5 });
    x += w;
  }
  return out;
}
