// Ruins: after the drink the world tilts. Red panel with two leaning, shattering columns,
// drifting debris, two captions and a small profile inset. Free scroll.
import { el, fit, PAL, clamp } from '../core/nx.js';
import { drawSprite, rng } from '../core/ink.js';
import { column } from '../art/ruins-columns.js';
import { bakeInset, drawInset } from '../art/ruins-inset.js';
import { chip } from '../art/ruins-debris.js';

const PX = 9.5, PY = 9, PW = 81.5, PH = 58; // panel rect in vw
const IY = 27, IH = 14.6;                   // inset top (below the panel top) and height in vw
const ARCS = [[0.5, 0.2, 0.19, -2.5, -1.45], [0.14, 0.86, 0.17, -1.2, -0.3], [0.86, 0.3, 0.2, 2.2, 3.1], [0.6, 0.93, 0.15, -2.3, -1.5]];

export default {
  id: 'ruins', height: 1077, bg: PAL.paper, theme: 'light',

  build(root) {
    const rect = { left: PX + 'vw', top: PY + 'vw', width: PW + 'vw', height: PH + 'vw' };
    this.cv = el('canvas', 'abs', root, rect);
    this.fx = el('canvas', 'abs', root, rect);
    const cap = (left, top, width, text) => {
      const c = el('div', 'cap', root, { left: left + 'vw', top: top + 'vw', width: width + 'vw', maxWidth: 'none' });
      c.textContent = text;
      return c;
    };
    this.caps = [
      cap(8.5, PY + 9.8, 38.5, 'The first sip rings through him like a struck bell. The ground tilts, and what has stood for a thousand years begins to lean.'),
      cap(48, PY + 46.9, 39, 'Columns split along their seams and shed their stone like petals. The saint can only watch the old world come apart around him.'),
    ];
    this.inset = el('canvas', 'inset', root, { left: '8.1vw', top: PY + IY + 'vw', width: '23.5vw', height: IH + 'vw' });
  },

  resize(nx) {
    const vw = nx.vw / 100;
    const { ctx, w, h } = fit(this.cv);
    ctx.fillStyle = PAL.red; ctx.fillRect(0, 0, w, h);
    column(ctx, { x: 22.4 * vw, y: 0, w: 9.8 * vw, len: h * 1.15, tilt: 0.207, crack: h * 0.62, seed: 7 });
    column(ctx, { x: 45.3 * vw, y: 0, w: 11.4 * vw, len: h * 1.15, tilt: 0.207, crack: h * 0.4, seed: 12 });

    this.f = fit(this.fx);
    const r = rng(31);
    this.chips = Array.from({ length: 13 }, (_, i) => {
      const big = i < 2;
      return {
        s: chip((big ? 4 + r() * 2.4 : 0.9 + r() * 1.5) * vw, 40 + i, { outline: big, tone: big ? 0.65 : 0.2 }),
        x: 0.08 + r() * 0.9, y: r(), par: 0.06 + r() * 0.3, rot: r() * 6.283, w: (r() - 0.5) * 1.2, ph: r() * 6.283,
      };
    });
    // rice-grain splinters, thicker towards the upper right where the columns are breaking up
    this.grains = Array.from({ length: 22 }, () => {
      const a = r(), b = r();
      return { x: 1 - a * a * 0.95, y: b * (0.5 + 0.5 * a), len: (0.3 + r() * 0.55) * vw, rot: 0.5 + r() * 0.7, par: 0.1 + r() * 0.4, ph: r() * 6.283 };
    });
    this.ic = fit(this.inset);
    this.ins = bakeInset(this.ic.w, this.ic.h, nx.flavor.color, nx.flavor.deep);
    this.ik = null;
  },

  update(f) {
    const { ctx, w, h } = this.f, vw = f.vw / 100, s = f.sv;
    ctx.clearRect(0, 0, w, h);
    for (const c of this.chips) {
      // debris floats up a little faster than the page and wraps outside the panel
      const y = ((((c.y - s * c.par - f.t * 0.006 * (0.4 + c.par)) % 1) + 1) % 1) * 1.2 - 0.1;
      drawSprite(ctx, c.s, c.x * w + Math.sin(f.t * 0.35 + c.ph) * vw * 0.5, y * h, 1, c.rot + (f.t * 0.3 + s * 1.5) * c.w);
    }
    ctx.fillStyle = PAL.white; ctx.beginPath();
    for (const g of this.grains) {
      const y = ((((g.y - s * g.par - f.t * 0.008 * (0.4 + g.par)) % 1) + 1) % 1) * 1.1 - 0.05, x = g.x * w + Math.sin(f.t * 0.3 + g.ph) * vw * 0.4;
      ctx.moveTo(x + g.len, y * h); ctx.ellipse(x, y * h, g.len, g.len * 0.32, -g.rot, 0, 6.283);
    }
    ctx.fill();
    ctx.strokeStyle = PAL.white; ctx.lineCap = 'round'; ctx.lineWidth = 0.4 * vw;
    ctx.setLineDash([1.2 * vw, 1 * vw, 0.35 * vw, 1.3 * vw]);
    ARCS.forEach(([x, y, rad, a0, a1], i) => {
      ctx.lineDashOffset = (f.t * 1.4 + s * 6 + i * 2.3) * vw * (i % 2 ? 1 : -1);
      ctx.beginPath(); ctx.ellipse(x * w, y * h - s * 0.05 * h, rad * w, rad * w * 0.62, -0.5, a0, a1); ctx.stroke();
    });
    ctx.setLineDash([]);

    // inside the inset, hatching and chips slide against the saint as the panel crosses the screen
    const k = clamp(((PY + IY + IH / 2) * vw - f.y - f.vh / 2) / (f.vh / 2), -1.2, 1.2), ik = Math.round(k * 300);
    if (ik !== this.ik) { this.ik = ik; drawInset(this.ic.ctx, this.ins, k); }

    const ty = -0.12 * (f.y - (PY * vw - 0.06 * f.vh));
    for (const c of this.caps) c.style.transform = `translate3d(0,${ty.toFixed(1)}px,0)`;
  },
};
