// The drink takes hold: a white funnel of spinning brush streaks on black, the saint tumbling through it.
// The stage is sticky and viewport-sized, but draws a taller "world" shifted by the scroll, so it reads as free scroll.
import { el, fit, PAL, clamp, smooth } from '../core/nx.js';
import { rng, hash, vnoise, drawSprite } from '../core/ink.js';
import { saintTumble, bakeGround, GROUND } from '../art/vortex-saint.js';

const SH = 1.63, CX = 0.485, SHEAR = 0.12, BEND = 0.7, BASE = 1.38, SINK = 0.18;
const WHITE = '#f6f4ee', GAP = 'rgba(22,19,20,.85)', HAIRLINE = 'rgba(22,19,20,.34)';
// funnel half-widths (fractions of vw) against height (in viewport heights)
const HL = [[-0.2, 0.315], [-0.05, 0.3], [0.03, 0.272], [0.12, 0.244], [0.32, 0.23], [0.52, 0.242], [0.82, 0.238], [1.02, 0.245], [1.16, 0.295], [1.28, 0.335], [1.345, 0.352], [1.368, 0.3], [BASE, 0]];
const HR = [[-0.1, 0.38], [0.1, 0.372], [0.16, 0.312], [0.23, 0.262], [0.33, 0.24], [0.48, 0.215], [0.78, 0.21], [0.98, 0.22], [1.1, 0.24], [1.2, 0.29], [1.28, 0.325], [1.345, 0.342], [1.368, 0.29], [BASE, 0]];
// screen height of the ground's horizon against scroll: the floor is nearly viewport-fixed while the funnel streams past
const HZ = [[-0.63, 0.92], [-0.315, 0.86], [-0.05, 0.76], [0.25, 0.66], [SH - 1, 0.6]];
const prof = (P, v) => {
  if (v <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (v <= P[i][0]) {
    const t = (v - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
    return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t * t * (3 - 2 * t);
  }
  return P[P.length - 1][1];
};
// streak rows wind round the funnel like a helix: they climb to the right, steeper towards both rims;
// the foot of the funnel sits level on the ground
const slope = v => SHEAR * (1 - 0.92 * smooth(0.96, 1.32, v));
const rise = (s, d, e) => s * d * (1 + BEND * d * d / (e * e + 1));
// orbiting debris rings: only their ends show beside the funnel. d = dash pattern (design px), gap = track spacing,
// dr = how far the ring trails the camera (viewport heights per screen scrolled)
const RINGS = [
  { v: 0.17, ox: 0, rx: 0.47, ry: 0.045, tilt: -0.04, sp: 0.5, lw: 6.5, gap: 0.05, dr: 0, d: [90, 16, 40, 420, 60, 14, 110, 500] },
  { v: 0.546, ox: -0.07, rx: 0.4, ry: 0.035, tilt: 0.42, sp: 0.65, lw: 7, gap: 0.04, dr: 0.4, d: [130, 14, 56, 16, 24, 150, 100, 18, 40, 260] },
  { v: 0.5, ox: 0, rx: 0.31, ry: 0.045, tilt: -0.3, sp: 0.8, lw: 6, gap: 0.06, dr: 0.2, d: [60, 12, 28, 110, 84, 16, 22, 200] },
  { v: 1.18, ox: 0, rx: 0.3, ry: 0.045, tilt: -0.14, sp: 0.75, lw: 6, gap: 0.06, dr: 0, d: [70, 14, 30, 120, 90, 14, 20, 200] },
  { v: BASE + 0.02, ox: 0, rx: 0.33, ry: 0.01, tilt: 0, sp: 0.4, lw: 8, gap: 0.22, dr: 0, d: [110, 70, 40, 100, 150, 170] },
];
const TRACK = [1, 0.66, 0.38];

export default {
  id: 'vortex', height: `${SH * 100}vh`, bg: PAL.dark, theme: 'dark',

  build(root) {
    const stage = el('div', 'stage', root);
    this.cv = el('canvas', 'fill', stage);
    const cap = el('div', 'cap', root, { left: '61vw', top: '53vh', width: '35vw', maxWidth: 'none', padding: '1.9vw 2vw' });
    cap.textContent = 'The first sip lands like a storm. The hall, the columns and the holy sound all come loose at once; the ground lets go of him, and the saint is spun weightless into the roaring white.';
    const r = rng(77);
    // streaks riding the turning surface: white ones lash out past the rim, grey hairlines cross the face
    this.trav = Array.from({ length: 170 }, (_, i) => {
      const dark = i % 2 === 0;
      return { v: r() * 1.36, k: dark ? 0.08 + r() * 0.74 : 1.0 + r() * 0.28, s0: r(), sp: 0.2 + r() * 0.4, len: dark ? 0.035 + r() * 0.11 : 0.015 + r() * 0.05, th: dark ? 0.9 + r() * 1.5 : 1.2 + r() * 2.6, dark };
    });
    this.specks = Array.from({ length: 90 }, () => {
      const side = r() < 0.6 ? -1 : 1;
      return { side, d: 0.25 + r() * r() * 0.24, v: 0.2 + Math.pow(r(), 0.6) * 1.15, s: 1.5 + r() * r() * 5, ph: r() * 9 };
    });
    this.eL = new Float32Array(1024); this.eR = new Float32Array(1024);
    this.spin = 0;
  },

  resize(nx) {
    this.dim = fit(this.cv, 1.5);
    const { w, h } = this.dim, k = w / 1440;
    this.saint = saintTumble(h * 0.561, { pal: { robe: nx.flavor.color, shade: nx.flavor.deep } });
    if (this.gw !== w || this.gh !== h) { this.ground = bakeGround(w, h, CX * w); this.gw = w; this.gh = h; } // flavour changes re-run resize; the floor has no colour
    this.rings = RINGS.map(g => ({ ...g, dash: TRACK.map((_, t) => g.d.map((_, i) => g.d[(i + t * 4) % g.d.length] * k * (1 - t * 0.15))) }));
  },

  update(f, nx) {
    if (!this.dim) return;
    const { ctx, w, h } = this.dim, hold = f.pointer.hold, pin = SH - 1;
    if (f.sv > -1 && SH - f.sv > f.pointer.ny) nx.hud.cursor('Hold'); // only while the pointer is over the black
    this.spin += f.dt * (1 + hold * 3.2);
    const spin = this.spin, cx = CX * w, k = w / 1440;
    // the mouth of the funnel flares wider as the camera drops towards it
    const pinch = 0.22 * (1 - smooth(-0.7, -0.1, f.sv)), half = (P, v) => prof(P, v) * w * (1 - pinch * smooth(0.3, 0, v));
    // once the stage unpins, the funnel sinks behind the paper edge instead of leaving at page speed
    const sink = clamp((f.sv - pin) * 0.67, 0, SINK) * h;
    const off = clamp(f.y, 0, pin * h) - sink, pad = 0.1 * w, y0 = off - pad, y1 = off + h + pad;
    ctx.clearRect(0, 0, w, h);

    const gy = (f.sv < pin ? prof(HZ, f.sv) + Math.min(f.sv, 0) : 0.6) * h + sink;
    if (gy - GROUND.horizon * h < h) ctx.drawImage(this.ground.c, 0, gy - GROUND.horizon * h, w, this.ground.h);

    ctx.save();
    ctx.translate(0, -off);
    ctx.strokeStyle = WHITE; ctx.fillStyle = WHITE; ctx.lineCap = 'round';
    for (const g of this.rings) {
      const y = (g.v + g.dr * clamp(f.sv, -0.4, pin)) * h, reach = g.rx * w * Math.abs(Math.sin(g.tilt)) + g.ry * w + 8;
      if (y + reach < y0 || y - reach > y1) continue;
      for (let t = 0; t < 3; t++) {
        const s = 1 - t * g.gap;
        ctx.lineWidth = g.lw * k * TRACK[t];
        ctx.setLineDash(g.dash[t]); ctx.lineDashOffset = -spin * g.sp * w * (0.26 - t * 0.04);
        ctx.beginPath(); ctx.ellipse(cx + g.ox * w, y, g.rx * w * s, g.ry * w * s, g.tilt, 0, 6.2832); ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.beginPath(); // loose chips hanging in the dark
    for (const s of this.specks) {
      const y = s.v * h + Math.sin(spin * 0.7 + s.ph) * 8;
      if (y < y0 || y > y1) continue;
      const x = cx + s.side * (s.d * w + Math.sin(spin * 0.4 + s.ph * 2) * 14), rad = s.s * k * (0.75 + 0.25 * Math.sin(spin * 2 + s.ph));
      ctx.moveTo(x + rad, y); ctx.ellipse(x, y, rad * 1.5, rad, -0.2, 0, 6.2832);
    }
    ctx.fill();

    // funnel: a solid core fringed by bristles, one per row; neighbours share their reach (brush bundles),
    // each grows and retracts on its own clock
    const pitch = Math.max(2.4, 3.2 * k), zone = 0.03 * w, tr = pitch * 0.62;
    const j0 = Math.floor(Math.max(y0, -0.14 * h) / pitch), j1 = Math.min(Math.ceil(y1 / pitch), Math.floor(BASE * h / pitch), j0 + 1023);
    for (const sd of [-1, 1]) {
      const P = sd < 0 ? HL : HR, E = sd < 0 ? this.eL : this.eR;
      ctx.beginPath();
      for (let j = j0; j <= j1; j++) {
        const y = j * pitch, v = y / h, sl = slope(v), fine = hash(j * 1.31 + sd * 7.7);
        const big = vnoise(j * 0.07 + sd * 31.7, spin * 0.5), med = vnoise(j * 0.33 + sd * 11.3, spin * 1.2 + 5);
        let ph = fine * 9 + spin * (0.6 + 1.1 * hash(j * 2.7 + sd)); ph -= Math.floor(ph);
        const env = Math.sin(Math.PI * ph), e = half(P, v), edge = e * (0.84 + 0.14 * big + 0.04 * med);
        E[j - j0] = Math.max(0, edge - zone * 0.5);
        if (edge < 2) continue;
        const len = w * (0.008 + 0.032 * big * big + 0.02 * med * (0.4 + 0.6 * env) + 0.008 * fine + (med > 0.72 ? 0.035 * env : 0));
        const tm = pitch * (0.27 + 0.36 * hash(j * 5.1 + sd));
        const d0 = sd * Math.max(0, edge - zone), d1 = sd * (edge + len * 0.5), d2 = sd * (edge + len * 0.88), d3 = sd * (edge + len);
        const r0 = y - rise(sl, d0, e), r1 = y - rise(sl, d1, e), r2 = y - rise(sl, d2, e);
        ctx.moveTo(cx + d0, r0 - tr); ctx.lineTo(cx + d1, r1 - tm); ctx.lineTo(cx + d2, r2 - tm * 0.8); ctx.lineTo(cx + d3, y - rise(sl, d3, e));
        ctx.lineTo(cx + d2, r2 + tm * 0.8); ctx.lineTo(cx + d1, r1 + tm); ctx.lineTo(cx + d0, r0 + tr);
      }
      ctx.fill();
    }
    const { eL, eR } = this;
    ctx.beginPath();
    for (let j = j0; j <= j1; j++) { const y = j * pitch, v = y / h, d = eL[j - j0]; ctx.lineTo(cx - d, y + rise(slope(v), d, half(HL, v))); }
    for (let j = j1; j >= j0; j--) { const y = j * pitch, v = y / h, d = eR[j - j0]; ctx.lineTo(cx + d, y - rise(slope(v), d, half(HR, v))); }
    ctx.fill();
    // black slits between bristles reach a little way into the white
    ctx.fillStyle = GAP; ctx.beginPath();
    for (let j = j0; j <= j1; j++) for (const sd of [-1, 1]) {
      const q = hash(j * 3.3 + sd * 1.7), E = (sd < 0 ? eL : eR)[j - j0];
      if (q < 0.66 || E < zone) continue;
      const y = j * pitch, v = y / h, sl = slope(v), e = half(sd < 0 ? HL : HR, v), th = pitch * 0.25;
      const a = sd * (E + zone * 0.4), b = sd * (E - w * (0.006 + 0.07 * hash(j * 7.9 + sd)) * (0.5 + 0.5 * Math.sin(spin * 1.7 + q * 40)));
      const ya = y - rise(sl, a, e);
      ctx.moveTo(cx + a, ya - th); ctx.lineTo(cx + b, y - rise(sl, b, e)); ctx.lineTo(cx + a, ya + th);
    }
    ctx.fill();
    for (const dark of [false, true]) {
      ctx.fillStyle = dark ? HAIRLINE : WHITE; ctx.beginPath();
      for (const s of this.trav) {
        if (s.dark !== dark) continue;
        const y = s.v * h;
        if (y < y0 || y > y1) continue;
        const ph = (s.s0 + spin * s.sp * 0.5) % 1, c = -Math.cos(Math.PI * ph), sn = Math.sin(Math.PI * ph), sl = slope(s.v);
        const e = half(c < 0 ? HL : HR, s.v), d = c * e * s.k, len = s.len * w * (0.3 + 0.7 * sn), th = s.th * k * (0.5 + 0.5 * sn);
        const ya = y - rise(sl, d - len, e), yb = y - rise(sl, d + len, e), ym = 2 * (y - rise(sl, d, e)) - (ya + yb) / 2;
        ctx.moveTo(cx + d - len, ya); ctx.quadraticCurveTo(cx + d, ym - th, cx + d + len, yb); ctx.quadraticCurveTo(cx + d, ym + th, cx + d - len, ya);
      }
      ctx.fill();
    }
    ctx.restore();

    // the saint: nearly pinned to the funnel, sinking slowly through it while the wind rocks him
    const sp = this.saint, fh = h * 0.561, hairTop = (0.43 + (f.sv + 0.32) * 0.21) * h;
    drawSprite(ctx, sp, 0.478 * w + Math.sin(spin * 1.1) * w * 0.004, hairTop + 0.506 * fh - clamp(f.y, 0, pin * h) + Math.sin(spin * 1.7) * h * 0.006,
      1, Math.sin(spin * 1.3) * (0.025 + hold * 0.05));
  },
};
