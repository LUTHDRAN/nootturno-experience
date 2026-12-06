// Dusk: paper dissolves into the dark of the hall through a vertical line screen whose lines
// swell and finally close into solid blots. Baked once; nothing moves.
// Same recipe as core/dissolve.js, but that helper hard-codes a strong per-line wobble and lets
// slivers of paper survive at full tone; here the lines sway together and the last rows are solid.
import { el, fit, mk, PAL } from '../core/nx.js';
import { lineScreen, fbm, hash } from '../core/ink.js';

const SEED = 3;

export default {
  id: 'dusk', height: '185vh', bg: PAL.paper,
  theme(f) { return f.p > 0.78 ? 'dark' : 'light'; },

  build(root) { this.cv = el('canvas', 'fill', root); },

  resize(nx) {
    const cv = this.cv, key = `${cv.clientWidth}|${cv.clientHeight}|${nx.dpr}`;
    if (key === this.key) return;
    this.key = key;
    const { ctx, w, h, dpr } = fit(cv, 1.5);
    const u = nx.u, pitch = Math.max(5, 9.5 * u), k = 1 / (190 * u), pad = Math.ceil(6 * u);
    const m = mk(w + pad * 2, h, dpr);

    lineScreen(m.ctx, 0, 0, w + pad * 2, h, {
      pitch, step: 3, color: PAL.dark, seed: SEED, max: 1.25, wobble: pitch * 0.06, wobbleLen: 60 * u,
      tone: (x, y) => {
        const g = y / h;
        // blots: a second noise field crossing zero; scattered at first, everywhere by g = 0.95
        // every line meets the blots at its own height, so their edges fray into vertical streaks, and just
        // inside the edge some lines stay thin for a stretch: pale slits in the black
        const i = Math.floor(x / pitch), ys = y + (hash(i * 3.7 + 1) - 0.5) * 64 * u;
        const nb = fbm(x * k * 1.9 + 31, ys * k * 1.5 + 7, 4) - 0.5 + (fbm(x * k * 8 + 3, ys * k * 7, 2) - 0.5) * 0.3;
        const b = (g - 0.76) * 4 + Math.max(0, g - 0.88) ** 2 * 200 + nb * 2.2;
        if (b > 0) return b < 0.3 && hash(i * 9.1 + Math.floor(ys / (34 * u)) * 5.3) > 0.7 ? 0.5 : 1.25;
        const n = fbm(x * k + SEED * 3.1, y * k * 0.5 + SEED, 4), fine = fbm(x * k * 5 + 9, y * k * 1.4, 2);
        let v = (g - 0.05) * 1.25 - 0.3 + (n - 0.5) * 1.7 + (fine - 0.5) * 0.3;
        if (v <= 0) return 0;
        v = Math.min(1, v) * Math.min(1, g / 0.1);
        return v * v * (3 - 2 * v) * 0.74;
      },
    });

    // copy in thin rows with a shared sideways sway: the lines stay parallel while they wave
    ctx.clearRect(0, 0, w, h);
    const rows = 2, sw = (w + pad * 2) * dpr;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let y = 0; y < m.c.height; y += rows) {
      const yy = y / dpr / u, dx = (Math.sin(yy / 64) * 2.4 + Math.sin(yy / 21 + 1.3) * 0.9 + Math.sin(yy / 7.5) * 0.35) * u;
      ctx.drawImage(m.c, 0, y, sw, rows, (dx - pad) * dpr, y, sw, rows);
    }
    ctx.restore();
    ctx.fillStyle = PAL.dark;
    ctx.fillRect(0, Math.floor(h * 0.955), w, h);
  },
};
