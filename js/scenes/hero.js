// Opening: full-bleed sky + logotype, which folds into a framed comic panel as the clouds
// billow up and the hooded saint walks out of them.
import { el, fit, mk, PAL, remap, smooth, lerp, ease } from '../core/nx.js';
import { brush, rng } from '../core/ink.js';
import { drawTitle, titleHeight } from '../art/title.js';
import { saintHooded } from '../art/hero-saint.js';
import { insetHood, insetFace } from '../art/hero-insets.js';

const PIN = 1.15; // screens the stage stays pinned

function sky(w, h, dpr) {
  const m = mk(w, h, dpr), c = m.ctx, r = rng(21);
  c.fillStyle = PAL.gray; c.fillRect(0, 0, w, h);
  // dry-brush wind: clusters of near-parallel strokes sweeping up to the right
  // broad dark bands first, then finer wisps (every sixth cluster is a pale one)
  for (let i = 0; i < 34; i++) {
    const big = i < 9, light = !big && i % 6 === 5;
    const cx = r() * w * 1.1 - w * 0.05, cy = r() * h * (big ? 0.75 : 0.9), len = w * (big ? 0.42 + r() * 0.4 : 0.14 + r() * 0.3);
    const ang = -0.1 - r() * 0.2, n = big ? 26 + Math.floor(r() * 22) : 4 + Math.floor(r() * 11), spread = h * (big ? 0.04 + r() * 0.045 : 0.012 + r() * 0.05);
    for (let k = 0; k < n; k++) {
      const off = (r() - 0.5) * spread * 2, l = len * (0.35 + r() * 0.65), s = (r() - 0.5) * len * 0.5;
      const x0 = cx + s * Math.cos(ang) - off * Math.sin(ang), y0 = cy + s * Math.sin(ang) + off * Math.cos(ang);
      const bend = (r() - 0.5) * h * 0.035 - (big ? h * 0.03 : 0);
      c.globalAlpha = light ? 0.45 : big ? 0.55 + r() * 0.4 : 0.5 + r() * 0.4;
      brush(c, [[x0, y0], [x0 + l * 0.5 * Math.cos(ang), y0 + l * 0.5 * Math.sin(ang) + bend], [x0 + l * Math.cos(ang), y0 + l * Math.sin(ang) + bend * 0.4]],
        { w: h * (0.002 + r() * (light ? 0.004 : big ? 0.016 : 0.011)), color: light ? '#a39d95' : big ? '#645e58' : '#6a645e' });
    }
  }
  c.globalAlpha = 1;
  return m.c;
}

export default {
  id: 'hero', height: `${(1 + PIN) * 100}vh`, bg: PAL.paper,
  theme: f => (f.sv < 0.22 ? 'gray' : 'light'),

  build(root) {
    const stage = el('div', 'stage', root);
    this.cv = el('canvas', 'fill', stage);
    this.saint = el('canvas', 'abs', stage, { left: 0, top: 0 });
    this.saint.style.transformOrigin = '0 0';
    this.hood = el('canvas', 'inset', root, { left: '4.5vw', top: '138vh', width: '16.2vw', height: '9.1vw' });
    this.face = el('canvas', 'inset', root, { left: '72vw', top: '157vh', width: '24.5vw', height: '12.4vw' });
    const cap = el('div', 'cap', root, { left: '59vw', top: '199vh', width: '32vw' });
    cap.textContent = 'For forty nights the saint has followed a sound only he can hear, across a land that has no name.';
    // cloud lumps: [x 0..1, radius factor, lift jitter, phase]
    const r = rng(5);
    this.lumps = Array.from({ length: 120 }, (_, i) => [(i + r()) / 120 * 1.12 - 0.06, 0.012 + r() * r() * 0.05, r(), r() * 6.28]);
    this.puffs = Array.from({ length: 14 }, () => [0.25 + r() * 0.5, 0.005 + r() * 0.013, 0.03 + r() * 0.12, r() * 6.28]);
  },

  resize(nx) {
    const { w, h, dpr } = fit(this.cv, 1.5);
    this.sky = sky(w, h, dpr);
    const tw = w * 0.512, th = titleHeight(tw);
    const tm = mk(tw * 1.1, th * 1.05, dpr);
    drawTitle(tm.ctx, tw * 0.55, 0, tw, '#fff');
    this.title = { c: tm.c, w: tw * 1.1, h: th * 1.05, top: h * 0.31 - (tw / 6.15) * 0.435 };
    this.sp = saintHooded(Math.min(h * 0.6, w * 0.36));
    const s = this.saint; s.width = this.sp.c.width; s.height = this.sp.c.height;
    s.style.width = this.sp.w + 'px'; s.style.height = this.sp.h + 'px';
    s.getContext('2d').drawImage(this.sp.c, 0, 0);
    let c = fit(this.hood); insetHood(c.ctx, c.w, c.h);
    c = fit(this.face); insetFace(c.ctx, c.w, c.h);
    this.dpr = dpr; nx.hud && (this.dirty = true);
  },

  update(f) {
    const { cv } = this, w = cv.clientWidth, h = cv.clientHeight, ctx = cv.getContext('2d');
    const sv = Math.max(0, Math.min(f.sv, PIN));
    const a = ease.io(remap(sv, 0.02, 0.46)), g = smooth(0, 0.86, sv);
    const L = w * 0.095 * a, T = h * 0.075 * a, R = w - w * 0.085 * a, B = h - h * 0.08 * a;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath(); ctx.rect(L, T, R - L, B - T); ctx.clip();
    ctx.drawImage(this.sky, 0, -sv * h * 0.12, w, h * 1.12);
    const ty = this.title.top - sv * h * 1.5;
    if (ty > -this.title.h) ctx.drawImage(this.title.c, w / 2 - this.title.w / 2, ty, this.title.w, this.title.h);

    // cloud bank: a mound that swells from the bottom edge
    const top = x => 0.17 + 0.05 * Math.exp(-(((x - 0.47) / 0.1) ** 2)) + g * (0.25 + 0.34 * Math.exp(-(((x - 0.47) / 0.25) ** 2)) + 0.05 * Math.sin(x * 9 + 1));
    ctx.fillStyle = PAL.white;
    ctx.beginPath();
    for (const [x, rf, j, ph] of this.lumps) {
      const rad = w * rf * (0.7 + 0.55 * g), cx = x * w, cy = h - top(x) * h * (0.86 + 0.2 * j) + rad * 0.3 + Math.sin(f.t * 0.5 + ph) * 2.5;
      ctx.moveTo(cx + rad, cy); ctx.arc(cx, cy, rad, 0, 6.2832);
      ctx.rect(cx - rad, cy, rad * 2, h - cy);
    }
    for (const [x, rf, lift, ph] of this.puffs) {
      const rad = w * rf * (0.8 + 0.5 * g), cy = h - (top(x) + lift * (0.5 + g)) * h + Math.sin(f.t * 0.7 + ph) * 4;
      ctx.moveTo(x * w + rad, cy); ctx.arc(x * w + Math.sin(ph) * w * 0.03 * g, cy, rad, 0, 6.2832);
    }
    ctx.fill();
    ctx.restore();

    // panel frame + a few stray comic gutters once the panel has formed
    if (a > 0.02) {
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1; ctx.globalAlpha = a;
      ctx.strokeRect(L + 0.5, T + 0.5, R - L - 1, B - T - 1);
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of [[0.3, 0.62, 0.3, 0.72], [0.3, 0.92, 0.3, 1], [0.595, 0.97, 0.595, 1], [0.045, 0.74, 0.205, 0.74], [0.205, 0.6, 0.205, 0.74]]) {
        ctx.moveTo(x0 * w + 0.5, y0 * h + 0.5); ctx.lineTo(x1 * w + 0.5, y1 * h + 0.5);
      }
      ctx.stroke(); ctx.globalAlpha = 1;
    }

    // the saint climbs out of the cloud and keeps walking towards the viewer's left
    const rise = ease.out(remap(sv, 0.3, 0.9)), grow = lerp(0.55, 1, ease.io(remap(sv, 0.4, 1.05)));
    const sx = w * 0.485, sy = lerp(h * 1.5, h * 0.885, rise) + Math.abs(Math.sin(sv * 14)) * h * 0.004;
    this.saint.style.transformOrigin = '0 0';
    this.hood = el('canvas', 'inset', root, { left: '4.5vw', top: '138vh', width: '16.2vw', height: '9.1vw' });
    this.face = el('canvas', 'inset', root, { left: '72vw', top: '157vh', width: '24.5vw', height: '12.4vw' });
    const cap = el('div', 'cap', root, { left: '59vw', top: '199vh', width: '32vw' });
    cap.textContent = 'For forty nights the saint has followed a sound only he can hear, across a land that has no name.';
    // cloud lumps: [x 0..1, radius factor, lift jitter, phase]
    const r = rng(5);
    this.lumps = Array.from({ length: 120 }, (_, i) => [(i + r()) / 120 * 1.12 - 0.06, 0.012 + r() * r() * 0.05, r(), r() * 6.28]);
    this.puffs = Array.from({ length: 14 }, () => [0.25 + r() * 0.5, 0.005 + r() * 0.013, 0.03 + r() * 0.12, r() * 6.28]);
  },

  resize(nx) {
    const { w, h, dpr } = fit(this.cv, 1.5);
    this.sky = sky(w, h, dpr);
    const tw = w * 0.512, th = titleHeight(tw);
    const tm = mk(tw * 1.1, th * 1.05, dpr);
    drawTitle(tm.ctx, tw * 0.55, 0, tw, '#fff');
    this.title = { c: tm.c, w: tw * 1.1, h: th * 1.05, top: h * 0.31 - (tw / 6.15) * 0.435 };
    this.sp = saintHooded(Math.min(h * 0.6, w * 0.36));
    const s = this.saint; s.width = this.sp.c.width; s.height = this.sp.c.height;
    s.style.width = this.sp.w + 'px'; s.style.height = this.sp.h + 'px';
    s.getContext('2d').drawImage(this.sp.c, 0, 0);
    let c = fit(this.hood); insetHood(c.ctx, c.w, c.h);
    c = fit(this.face); insetFace(c.ctx, c.w, c.h);
    this.dpr = dpr; nx.hud && (this.dirty = true);
  },

  update(f) {
    const { cv } = this, w = cv.clientWidth, h = cv.clientHeight, ctx = cv.getContext('2d');
    const sv = Math.max(0, Math.min(f.sv, PIN));
    const a = ease.io(remap(sv, 0.02, 0.46)), g = smooth(0, 0.86, sv);
    const L = w * 0.095 * a, T = h * 0.075 * a, R = w - w * 0.085 * a, B = h - h * 0.08 * a;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath(); ctx.rect(L, T, R - L, B - T); ctx.clip();
    ctx.drawImage(this.sky, 0, -sv * h * 0.12, w, h * 1.12);
    const ty = this.title.top - sv * h * 1.5;
    if (ty > -this.title.h) ctx.drawImage(this.title.c, w / 2 - this.title.w / 2, ty, this.title.w, this.title.h);

    // cloud bank: a mound that swells from the bottom edge
    const top = x => 0.17 + 0.05 * Math.exp(-(((x - 0.47) / 0.1) ** 2)) + g * (0.25 + 0.34 * Math.exp(-(((x - 0.47) / 0.25) ** 2)) + 0.05 * Math.sin(x * 9 + 1));
    ctx.fillStyle = PAL.white;
    ctx.beginPath();
    for (const [x, rf, j, ph] of this.lumps) {
      const rad = w * rf * (0.7 + 0.55 * g), cx = x * w, cy = h - top(x) * h * (0.86 + 0.2 * j) + rad * 0.3 + Math.sin(f.t * 0.5 + ph) * 2.5;
      ctx.moveTo(cx + rad, cy); ctx.arc(cx, cy, rad, 0, 6.2832);
      ctx.rect(cx - rad, cy, rad * 2, h - cy);
    }
    for (const [x, rf, lift, ph] of this.puffs) {
      const rad = w * rf * (0.8 + 0.5 * g), cy = h - (top(x) + lift * (0.5 + g)) * h + Math.sin(f.t * 0.7 + ph) * 4;
      ctx.moveTo(x * w + rad, cy); ctx.arc(x * w + Math.sin(ph) * w * 0.03 * g, cy, rad, 0, 6.2832);
    }
    ctx.fill();
    ctx.restore();

    // panel frame + a few stray comic gutters once the panel has formed
    if (a > 0.02) {
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1; ctx.globalAlpha = a;
      ctx.strokeRect(L + 0.5, T + 0.5, R - L - 1, B - T - 1);
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of [[0.3, 0.62, 0.3, 0.72], [0.3, 0.92, 0.3, 1], [0.595, 0.97, 0.595, 1], [0.045, 0.74, 0.205, 0.74], [0.205, 0.6, 0.205, 0.74]]) {
        ctx.moveTo(x0 * w + 0.5, y0 * h + 0.5); ctx.lineTo(x1 * w + 0.5, y1 * h + 0.5);
      }
      ctx.stroke(); ctx.globalAlpha = 1;
    }

    // the saint climbs out of the cloud and keeps walking towards the viewer's left
    const rise = ease.out(remap(sv, 0.3, 0.95)), grow = lerp(0.6, 1, ease.io(remap(sv, 0.45, PIN)));
    const sx = w * 0.487, sy = lerp(h * 1.55, h * 0.9, rise) - (grow - 0.6) * h * 0.12 + Math.abs(Math.sin(sv * 14)) * h * 0.006;
    this.saint.style.transform = `translate3d(${sx - this.sp.ax * grow}px, ${sy - this.sp.ay * grow}px, 0) scale(${grow})`;
  },
};
