// Startled eyes right after the drink. Free-scrolling panel on dark; the vortex begins directly beneath it.
import { el, fit, PAL, clamp, lerp } from '../core/nx.js';
import { rng } from '../core/ink.js';
import { bakeFace, drawWideEyes, FACE_H, EYE_Y } from '../art/eyes-wide.js';

export default {
  id: 'eyes', height: 'calc(10vh + 25.4vw)', bg: PAL.dark, theme: 'dark',

  build(root) {
    this.cv = el('canvas', 'panel', root, { left: '10vw', top: '10vh', width: '81vw', height: '25.4vw' });
    this.deb = el('canvas', 'abs', root, { left: '0', bottom: '0', width: '10vw', height: '9vw' });
  },

  resize() {
    this.dim = fit(this.cv);
    this.face = bakeFace(this.dim.w, this.dim.h);
    // first debris of the vortex orbiting past the panel's lower-left corner: paired bars, like its rings
    const { ctx, w, h } = fit(this.deb), r = rng(8), k = w / 144;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#f4f1ea'; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const x = w * (0.1 + r() * 0.55), y = h * (0.34 + r() * 0.58), len = w * (0.08 + r() * r() * 0.5), pair = r() < 0.6;
      for (const [o, lw, s] of pair ? [[0, 5.5, 1], [8, 2.6, 0.6 + r() * 0.3]] : [[0, 3 + r() * 3, 1]]) {
        ctx.lineWidth = lw * k;
        ctx.beginPath(); ctx.moveTo(x + o * k, y + o * k); ctx.lineTo(x + o * k + len * s, y + o * k + len * s * 0.13); ctx.stroke();
      }
    }
  },

  update(f, nx) {
    if (!this.face) return;
    const { ctx, w, h } = this.dim, p = f.pointer, hold = p.hold;
    if (0.1 - f.sv < p.ny) nx.hud.cursor('Hold'); // pointer has reached the panel
    // the face drifts down inside its frame as the panel climbs the screen (eyes near the top edge at first, brows revealed last)
    const dy = clamp((0.56 - (0.1 - f.sv - 0.19) * 0.611 - EYE_Y) * h, h - FACE_H * h, 0);
    const shake = hold * w * 0.0018;
    ctx.drawImage(this.face.c, 0, dy, w, FACE_H * h);
    drawWideEyes(ctx, w, h, {
      iris: f.flavor.color, deep: f.flavor.deep, dy,
      pupil: lerp(0.46, 0.7, hold) + Math.sin(f.t * 2.3) * 0.015,
      look: [(p.nx - 0.5) * 1.6, (p.ny - 0.5) * 1.2],
      jx: Math.sin(f.t * 61) * shake, jy: Math.cos(f.t * 53) * shake,
    });
  },
};
