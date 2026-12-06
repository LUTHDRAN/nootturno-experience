// Red curtain, full bleed. A hand reaches in from the right; "Hold & Move" lets it pinch and tug the folds.
import { el, fit, PAL, lerp, clamp } from '../core/nx.js';
import { brush, rng, drawSprite, sprite } from '../core/ink.js';
import { handSprite, DW } from '../art/curtain-hand.js';

const PIN = 1.2;
const BOX = [0.015, 0.65, 0.285, 0.28]; // framed inset, fractions of the stage

/** Fold/crack lines in normalised stage space: leaning strokes broken into offset segments, plus short nicks. */
function makeFolds(seed) {
  const r = rng(seed), out = [];
  let x = -0.14;
  while (x < 1.04) {
    x += 0.03 + r() * 0.085;
    const lean = 0.078 + r() * 0.035, heavy = r() < 0.36;
    let v = -0.06 + r() * 0.12;
    while (v < 1.04) {
      const v1 = Math.min(1.08, v + 0.16 + r() * 0.5), jog = (r() - 0.5) * 0.012, pts = [];
      for (let i = 0; i <= 5; i++) { const vv = v + ((v1 - v) * i) / 5; pts.push([x + lean * (1 - vv) + jog + (r() - 0.5) * 0.004, vv]); }
      out.push({ pts, w: (heavy ? 5.6 : 2.5) * (0.7 + r() * 0.8) });
      v = v1 + 0.012 + r() * 0.12;
    }
  }
  for (let i = 0; i < 80; i++) {
    const x0 = r() * 1.16 - 0.1, v0 = r(), len = 0.025 + r() * 0.1;
    out.push({ pts: [[x0 + 0.09 * (1 - v0), v0], [x0 + 0.09 * (1 - v0 - len / 2) + (r() - 0.5) * 0.003, v0 + len / 2], [x0 + 0.09 * (1 - v0 - len), v0 + len]], w: 1.1 + r() * 1.7 });
  }
  return out;
}

export default {
  id: 'curtain', height: `${(PIN + 1) * 100}vh`, bg: PAL.red, theme: 'red',

  build(root) {
    const stage = el('div', 'stage', root);
    this.cv = el('canvas', 'fill', stage);
    this.cap = el('div', 'cap', stage, { left: '5vw', top: '27vh', whiteSpace: 'nowrap' });
    this.cap.textContent = 'A hand parts the crimson veil.';
    this.box = el('div', 'abs', stage, { left: '1.5vw', top: '65vh', width: '28.5vw', height: '28vh', border: '1px solid rgba(22,19,20,.6)' });
    this.folds = makeFolds(31);
    this.fine = makeFolds(77);
    this.hx = this.hy = 0;
  },

  resize(nx) {
    this.c = fit(this.cv);
    // 1 design px of the hand = 1 px of the 2560-wide reference frame
    const W = (nx.vw * DW) / 2560, key = `${W}|${nx.dpr}`;
    if (key !== this.key) { this.key = key; this.hand = handSprite(W); this.lines = handSprite(W, { lines: true }); }
    // the inset is its own little picture: a wider view of the same veil, so its folds are finer and closer
    const { w, h } = this.c, bw = BOX[2] * w, bh = BOX[3] * h, z = 1.75;
    this.inset = sprite(bw, bh, 0, 0, c => {
      c.fillStyle = PAL.red; c.fillRect(0, 0, bw, bh);
      for (const fo of this.fine) brush(c, fo.pts.map(([a, b]) => [(a - 0.2) * bw * z, (b - 0.3) * bh * z]), { w: fo.w * nx.u * 0.42, seg: 4, profile: q => clamp(Math.sin(Math.PI * q) * 2.4) });
    });
  },

  update(f, nx) {
    const { ctx, w, h } = this.c, sv = f.sv, u = f.u, p = f.pointer, hold = p.hold;
    if (sv > -0.5 && sv < PIN + 0.5) nx.hud.cursor('Hold &\nMove');

    // caption and frame arrive a touch slower than the page
    const lag = `translate3d(0, ${(20 * Math.min(0, sv)).toFixed(2)}vh, 0)`;
    this.cap.style.transform = lag; this.box.style.transform = lag;

    // the hand trails the pointer; held, the pinch stays right on the cursor disc
    const follow = lerp(0.3, 1, hold), k = 1 - Math.exp(-f.dt * 7);
    // the forearm sprite ends 0.6 vw right of the thumb: never drag that end into view
    this.hx += (Math.max(-0.24 * w, (p.nx - 0.673) * w * follow) - this.hx) * k;
    this.hy += ((p.ny - 0.605) * h * follow - this.hy) * k;
    // holds its place in the viewport while the stage rises around it, then leaves at ~1/4 scroll speed
    const drift = (Math.min(0, sv) + 0.73 * Math.max(0, sv - PIN)) * h;
    const px = w * 0.652 + this.hx - hold * 10 * u, py = h * 0.586 + this.hy + drift + hold * 6 * u;

    ctx.fillStyle = PAL.red; ctx.fillRect(0, 0, w, h);
    const rx = w * 0.17, ry = h * 0.34, t = f.t;
    for (const fo of this.folds) {
      const pts = fo.pts.map(([a, b]) => {
        let X = a * w, Y = b * h;
        const g = Math.exp(-(((X - px) / rx) ** 2) - ((Y - py) / ry) ** 2);
        X += Math.sin(t * 0.7 + b * 3.1 + a * 9) * 1.4 * u * (1 + 2 * hold) + g * hold * ((px - X) * 0.42 + this.hx * 0.5);
        Y += g * hold * this.hy * 0.3;
        return [X, Y];
      });
      brush(ctx, pts, { w: fo.w * u, seg: 5, profile: q => clamp(Math.sin(Math.PI * q) * 2.4) });
    }
    ctx.drawImage(this.inset.c, BOX[0] * w, (BOX[1] + 0.2 * Math.min(0, sv)) * h, this.inset.w, this.inset.h);
    drawSprite(ctx, this.hand, px, py, 1, -0.035 * hold);
    // the engraving breathes: extra lines swell up the back of the hand, more so while pulling
    drawSprite(ctx, this.lines, px, py, 1, -0.035 * hold, clamp(0.3 + 0.3 * Math.sin(t * 1.7) + 0.4 * hold));
  },
};
