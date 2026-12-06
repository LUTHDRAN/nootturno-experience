// Pedestal: a flat red field scrolls by at page speed while two layers drift up more slowly in
// front of it: the saint with the pedestal and its three bottles (about half speed) and, slower
// still, the dunes. The next scene's upper edge finally closes over his feet and the sand.
import { el, fit, PAL } from '../core/nx.js';
import { drawSprite } from '../core/ink.js';
import { saintFront } from '../art/saint-front.js';
import { pedestal, dunes } from '../art/pedestal-art.js';

const H = 160, RECT = 43;          // scene height, red field top (vh)
// where things sit on screen at the moment the scene top reaches the viewport top
const HEAD = 56.2, SH = 32.2;      // saint's crown (vh), his height (vw)
const DUNE = 74.2, CREST = 20.15;  // left end of the dune crest (vh), its height over the dunes' ground line (vw)
const FX = 26, FW = 36, FH = 38, FEET = 34.5, SX = 40.4;   // figure canvas box, feet line in it, saint's x (vw)
const DH = 31, DLINE = 21.5;       // dune canvas height and ground line in it (vw)
const K = 0.47, EASE = 40;         // the figures drift at K of the scroll speed; span over which that settles (vh)
const KD = 0.625, KD2 = 0.5, KNEE = 85;      // the dunes sink faster, a little less so past KNEE vh
// past SHEAR0 vh the dune layer shears about PIVOT (vw): its right end gains SHEAR vh per vh scrolled
const SHEAR = 0.1, SHEAR0 = 30, PIVOT = 30;
const CAPK = 0.1;                  // the caption runs this much ahead of the page

export default {
  id: 'pedestal', height: `${H}vh`, bg: PAL.paper, theme: 'light',

  build(root) {
    root.style.overflow = 'clip';
    el('div', 'abs framed', root, { left: '9.5vw', width: '81.5vw', top: `${RECT}vh`, height: `${H - RECT}vh`, background: PAL.red });
    const d = this.dune = el('div', 'abs', root, { left: '0', top: '0', width: '100%', transformOrigin: `${PIVOT}vw 0` });
    this.cvD = el('canvas', '', d, { width: '100%', height: `${DH}vw` });
    el('div', '', d, { height: `${H + 60}vh`, marginTop: '-1px', background: PAL.white });
    this.fig = el('canvas', 'abs', root, { left: `${FX}vw`, top: '0', width: `${FW}vw`, height: `${FH}vw` });
    d.style.willChange = this.fig.style.willChange = 'transform';
    this.cap = el('div', 'cap', root, { left: '5vw', top: `${RECT + 23}vh`, width: '25.3vw' });
    this.cap.textContent = 'In front of him, a large pedestal: three vessels waiting in the silence.';
  },

  resize(nx) {
    const vw = nx.vw / 100, vh = nx.vh / 100, feetHome = HEAD * vh + SH * vw;
    // drift: K of the scroll speed until `a`, easing to a stop at `b` with his feet on the scene's lower edge
    this.max = Math.max(0, H * vh - feetHome);
    this.a = Math.max(0, (this.max - 0.5 * K * EASE * vh) / K);
    this.b = this.a + (this.max - K * this.a) * 2 / K;
    this.homeS = feetHome - FEET * vw;
    this.homeD = DUNE * vh + (CREST - DLINE) * vw;

    const key = `${nx.vw}|${nx.dpr}`;
    if (key === this.key) return;
    this.key = key;
    let c = fit(this.cvD);
    c.ctx.clearRect(0, 0, c.w, c.h);
    dunes(c.ctx, c.w, c.h, DLINE * vw, vw);

    c = fit(this.fig);
    const ctx = c.ctx, feet = FEET * vw, sh = SH * vw, sx = (SX - FX) * vw;
    ctx.clearRect(0, 0, c.w, c.h);
    drawSprite(ctx, saintFront(sh), sx, feet);
    drawSprite(ctx, pedestal(sh), sx + 0.293 * sh, feet + 0.025 * sh);
  },

  update(f) {
    const { a, b } = this, y = f.y, vh = f.vh / 100, o = y / vh;
    let off = K * y;
    if (y >= b) off = this.max;
    else if (y > a) { const t = y - a; off = K * (a + t - 0.5 * t * t / (b - a)); }
    const sink = (KD * Math.min(o, KNEE) + KD2 * Math.max(0, o - KNEE)) * vh;
    const shear = Math.atan(-SHEAR * Math.max(0, o - SHEAR0) * vh / f.vw);
    this.fig.style.transform = `translate3d(0,${(this.homeS + off).toFixed(1)}px,0)`;
    this.dune.style.transform = `translate3d(0,${(this.homeD + sink).toFixed(1)}px,0) skewY(${shear.toFixed(5)}rad)`;
    this.cap.style.transform = `translate3d(0,${(-CAPK * y).toFixed(1)}px,0)`;
  },
};
