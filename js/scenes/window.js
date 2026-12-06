// Round window: glitchy colonnade line-art revealed in strips, a white ring around the sun disc,
// and the saint as a flat grey shadow that lags behind the scroll.
import { el, fit, PAL, clamp, remap, smooth } from '../core/nx.js';
import { saintShadow } from '../art/saint-shadow.js';
import { colonnade, sunDisc, ringArt, strips } from '../art/window-art.js';

const PW = 69, PX = 15.5, TOP = 36;          // panel width / left (vw), top margin (vh)
const CY = 0.495, RO = 0.393, RI = 0.3465;   // ring centre y and radii, as fractions of the panel width
const SIL = 36;                              // baked silhouette height (vw)

function mount(holder, canvas, w, h) {
  canvas.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;will-change:transform`;
  holder.replaceChildren(canvas);
}

export default {
  id: 'window', height: `calc(${TOP + 16}vh + ${PW}vw)`, bg: PAL.paper, theme: 'light',

  build(root) {
    const panel = this.panel = el('div', 'panel', root, { left: `${PX}vw`, top: `${TOP}vh`, width: `${PW}vw`, height: `${PW}vw`, background: PAL.white });
    this.art = el('div', 'fill', panel);
    this.cover = el('canvas', 'fill', panel);
    const disc = this.disc = el('div', 'abs', panel, { overflow: 'hidden', borderRadius: '50%' });
    this.red = el('div', 'fill', disc);
    this.hot = el('div', 'fill', disc);
    this.sil = el('div', 'fill', disc);
    this.ring = el('canvas', 'fill', panel);
    this.bar = el('div', 'abs', root, { left: '21.5vw', top: `calc(${TOP}vh + ${PW * CY + 8}vw)`, width: '16.8vw', height: '4.7vw', background: PAL.white, zIndex: 6 });
    this.bar.style.willChange = 'transform';
  },

  resize(nx) {
    const P = this.P = this.panel.clientWidth, key = `${P}|${nx.vh}|${nx.dpr}`;
    if (key === this.key) return;            // nothing here depends on the flavour
    this.key = key;
    const dpr = Math.min(nx.dpr, 1.5), H = Math.max(P, nx.vh * 1.03);
    mount(this.art, colonnade(P, H, dpr), P, H);
    this.artC = this.art.firstChild;

    const Ri = RI * P + 1, D = Ri * 2;
    Object.assign(this.disc.style, { left: `${P / 2 - Ri}px`, top: `${CY * P - Ri}px`, width: `${D}px`, height: `${D}px` });
    mount(this.red, sunDisc(D, false, dpr), D, D);
    mount(this.hot, sunDisc(D, true, dpr), D, D);
    const s = this.spr = saintShadow(SIL * nx.vw / 100);
    mount(this.sil, s.c, s.w, s.h);
    Object.assign(s.c.style, { left: `${Ri - s.ax}px`, top: `${Ri - s.ay}px`, transformOrigin: `${s.ax}px ${s.ay}px` });

    const c = fit(this.ring);
    ringArt(c.ctx, P, CY * P, RO * P, RI * P, 0.033 * P);
    this.cov = fit(this.cover, 1).ctx;
    this.strips = strips(P);
    this.lastR = -1;
  },

  reveal(r) {
    if (r === this.lastR) return;
    this.lastR = r;
    const c = this.cov, P = this.P;
    c.clearRect(0, 0, P, P);
    if (r >= 1) return;
    c.fillStyle = PAL.white;
    for (const s of this.strips) {
      const g = clamp((r - s.d) / (1 - s.d)), len = P * (s.early ? g * g : g * g * g * g);
      c.fillRect(s.x, len, s.w, P - len);
    }
  },

  update(f) {
    const P = this.P, vw = f.vw / 100;
    const ty = TOP * f.vh / 100 - f.y;                 // panel top on screen
    const r = remap(ty / f.vh, 1, 0.04);
    this.reveal(r);
    // the line-art travels at half the scroll speed inside its frame
    this.artC.style.transform = `translate3d(0,${(-0.5 * ty).toFixed(1)}px,0)`;
    this.hot.style.opacity = (1 - smooth(0.66, 0.95, r)).toFixed(3);
    this.ring.style.opacity = smooth(0.72, 0.95, r).toFixed(3);

    const d = clamp((ty + CY * P - f.vh / 2) / vw, -45, 48);   // ring centre below viewport centre (vw)
    // the shadow hangs back while the window rises into place, then rides with it; it is a touch larger at first
    const lag = 0.5 * (d + 6 + Math.hypot(d + 6, 4));
    const h = 33 + 0.05 * d, base = h - 7.7 - 0.3 * lag;
    this.spr.c.style.transform = `translate3d(${(0.4 * vw).toFixed(1)}px,${(base * vw).toFixed(1)}px,0) scale(${(h / SIL).toFixed(4)})`;
    this.bar.style.transform = `translate3d(0,${(0.106 * d * vw).toFixed(1)}px,0)`;
  },
};
