// Profile close-up: a tall framed panel with the saint's bust breaking out of the top,
// and two captions that travel faster than the page.
import { el, fit, PAL } from '../core/nx.js';
import { brush, drawSprite, rng } from '../core/ink.js';
import { profileBust, FRAME } from '../art/profile-bust.js';

const FT = 16;            // frame top inside the section (vw)
const CT = FT - 10.8;     // canvas top (vw); leaves room for the head above the frame
const FX = 6, FW = 24;    // frame left inside the canvas / frame width (vw)
const REF = FT - 13.9;    // scroll (vw) at which bust and frame sit exactly as traced
const BUST = 0.17;        // the bust drifts up through the frame ...
const BOTTOM = 0.35;      // ... while the frame's bottom edge closes in from below
const CAP_SPEED = 0.4;    // captions move 1.4x the scroll

export default {
  id: 'profile', height: '60vw', bg: PAL.paper, theme: 'light',

  build(root) {
    const box = { left: '32.5vw', top: `${CT}vw`, width: '34.8vw', height: `${60 - CT}vw` };
    this.bg = el('canvas', 'abs', root, box);
    this.cv = el('canvas', 'abs', root, box);
    this.caps = [
      ['The saint finally catches a glimpse of what he was seeking since he went on his pilgrimage.', { left: '14vw', top: `${FT + 7.7}vw`, width: '28vw' }],
      ['At the sight of it he presses on, ever stronger, his determination burning steady.', { left: '58vw', top: `${FT + 21.3}vw`, width: '26.5vw' }],
    ].map(([text, style]) => {
      const c = el('div', 'cap', root, { ...style, maxWidth: 'none' });
      c.textContent = text;
      return c;
    });
  },

  resize(nx) {
    const { ctx, w, h } = fit(this.bg), vw = nx.vw / 100;
    ctx.clearRect(0, 0, w, h);
    // stray pencil scratches on the paper around the panel
    const r = rng(21);
    for (const [x, y, a] of [[0.06, 0.2, -1.1], [0.93, 0.16, 1.2], [0.9, 0.3, -0.9], [0.05, 0.5, 0.4], [0.97, 0.56, 0.2], [0.08, 0.84, -0.6], [0.74, 0.3, -1.0], [0.72, 0.4, -0.5]]) {
      const len = w * (0.03 + 0.03 * r()), dx = Math.cos(a) * len, dy = Math.sin(a) * len;
      brush(ctx, [[x * w, y * h], [x * w + dx * 0.5, y * h + dy * 0.5 + 1], [x * w + dx, y * h + dy]], { w: 1.3, color: '#8d8880' });
    }
    this.unit = (FW / FRAME.w) * vw;
    this.bust = profileBust(this.unit);
    this.f = fit(this.cv);
    this.key = null;
    this.mid = this.caps.map(c => c.offsetTop + c.offsetHeight / 2);
  },

  update(f) {
    this.caps.forEach((c, i) => {
      const d = this.mid[i] - f.y - f.vh / 2;
      c.style.transform = `translate3d(0, ${(d * CAP_SPEED).toFixed(1)}px, 0)`;
    });

    const vw = f.vw / 100, d = f.y - REF * vw, key = Math.round(d * 4);
    if (key === this.key) return;
    this.key = key;
    const { ctx, w, h } = this.f, u = this.unit;
    const fx = FX * vw, fy = (FT - CT) * vw, fw = FW * vw, fh = Math.max(6 * vw, FRAME.h * u - BOTTOM * d);
    const X = x => fx + x * fw, Y = y => fy + y * fw;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(190, 160, 90, 0.07)'; ctx.fillRect(fx, fy, fw, fh);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, fx + fw - 0.5, fy + fh - 0.5); ctx.clip(); // cropped by the frame's right and bottom edges only
    drawSprite(ctx, this.bust, fx, fy + FRAME.h * u - BUST * d);
    ctx.restore();
    ctx.lineWidth = 1; ctx.strokeStyle = PAL.ink;
    ctx.strokeRect(fx + 0.5, fy + 0.5, fw - 1, fh - 1);
    // sketchy overshoots at the corners, like a hand-ruled panel
    ctx.beginPath();
    for (const [x0, y0, x1, y1] of [[0.97, -0.04, 1.0, 0.03], [1.0, 0.0, 1.035, -0.012], [-0.03, 0.0, 0.02, 0.004], [1.006, 0.02, 1.004, 0.5]]) {
      ctx.moveTo(X(x0), Y(y0)); ctx.lineTo(X(x1), Y(y1));
    }
    ctx.moveTo(fx - 0.03 * fw, fy + fh - 0.1 * fw); ctx.lineTo(fx, fy + fh - 0.04 * fw);
    ctx.stroke();
  },
};
