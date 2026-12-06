// Closing statement: a torn red field rises over the dark and carries "INDULGE NOW / ATONE LATER".
import { el, fit, PAL, lerp, ease, remap } from '../core/nx.js';
import { fbm } from '../core/ink.js';

const ORNAMENT = `<svg viewBox="0 0 46 22" fill="currentColor"><path d="M2 11c6-5 10-5 14-1 2-6 9-8 14-5-3 1-5 3-5 5 6-3 13-2 19 1-6 3-13 4-19 1 0 2 2 4 5 5-5 3-12 1-14-5-4 4-8 4-14-1z"/></svg>`;

export default {
  id: 'end', height: '175vh', bg: PAL.dark, theme: 'dark',

  build(root) {
    const stage = el('div', 'stage', root);
    this.red = el('div', 'end-red', stage);
    this.edge = el('canvas', '', this.red);
    el('div', 'body', this.red);
    this.title = el('div', 'end-title', this.red);
    // Λ (lambda) stands in for the crossbar-less A of the original lettering
    this.title.innerHTML = `<div><span>INDULGE NOW</span></div><div>${ORNAMENT}<span>ΛTONE <i class="lig" style="font-style:normal">L</i>ΛTER</span>${ORNAMENT}</div>`;
    this.lines = [...this.title.querySelectorAll('span')];
  },

  resize(nx) {
    const { ctx, w, h } = fit(this.edge);
    ctx.clearRect(0, 0, w, h);
    const y = x => h * (0.2 + 0.62 * fbm(x / (w * 0.16) + 3.3, 1.7, 4)) + h * 0.07 * fbm(x / 9, 4.2, 2);
    const trace = dy => { ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 2) ctx.lineTo(x, y(x) + dy); ctx.lineTo(w, h); ctx.closePath(); };
    ctx.fillStyle = '#ff4a3d'; trace(-1.5 * nx.u); ctx.fill();
    ctx.fillStyle = PAL.red; trace(0); ctx.fill();
    // squeeze each line to the measured widths of the original (64.5vw / 55vw)
    [0.645, 0.55].forEach((frac, i) => {
      const s = this.lines[i]; s.style.transform = 'none';
      const k = (frac * nx.vw) / Math.max(1, s.offsetWidth);
      s.style.transform = `scaleX(${k.toFixed(4)})`;
      s.style.margin = `0 ${((k - 1) * s.offsetWidth / 2).toFixed(1)}px`;
    });
  },

  update(f) {
    // the red follows straight behind the dissolve; the lettering settles as the stage pins
    const q = ease.out(remap(f.sv, -0.9, 0.35));
    this.red.style.transform = `translate3d(0, ${lerp(0.1, 0.21, q) * f.vh}px, 0)`;
    this.title.style.transform = `translate3d(0, ${lerp(0.3, 0, q) * f.vh}px, 0)`;
  },
};
