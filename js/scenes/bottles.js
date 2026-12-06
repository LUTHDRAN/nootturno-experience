// Choose-your-flavour line-up: a full-bleed line screen that drips into black, three bottles hovering
// over a white slab seen from above, then edge-on. Clicking a bottle sets the flavour for the rest of the story.
import { el, fit, mk, PAL, FLAVORS, nx, clamp, smooth, lerp } from '../core/nx.js';
import { lineScreen, fbm, hash, drawSprite, sprite, rng } from '../core/ink.js';
import { bottleSprite } from '../art/bottle.js';

const PIN = 0.62;                 // screens the line-up holds still
const XS = [0.36, 0.495, 0.645];  // bottle centres (fraction of viewport width)
const ORDER = ['blue', 'green', 'yellow'];
const REST = [0.066, 0, 0.058];    // idle hover height (fraction of viewport height): the middle one stands on the slab
const LEAN = [0.012, 0, -0.016];

function band(w, h, u) {
  const m = mk(w, h, Math.min(nx.dpr, 2)), c = m.ctx, pitch = 9.5 * u, dash = h * 0.085;
  c.fillStyle = PAL.white; c.fillRect(0, 0, w, h * 0.93);
  lineScreen(c, 0, dash * 0.7, w, h, {
    pitch, step: 3, seed: 21, max: 1.08, wobble: pitch * 0.16, wobbleLen: 58 * u,
    tone: (x, y) => {
      const v = y / h, i = Math.floor(x / pitch);
      // every white line ends at its own height, a few run on as long drips
      const end = 0.5 + 0.2 * hash(i * 1.7 + 3) + 0.08 * fbm(i * 0.17, 1.3, 2) + (hash(i * 9.1) > 0.88 ? 0.14 : 0);
      // the dark lines fatten on the way down, then each white line stops in a blunt drip
      const t = 0.25 + 0.04 * Math.sin(y / (37 * u) + i) + 0.3 * smooth(0.1, end, v) + 0.9 * smooth(end - 0.016, end, v);
      return Math.min(1.08, t * smooth(0, dash * 1.3, y));
    },
  });
  // the top edge reads as a surface: a few rows of broken horizontal ticks
  c.fillStyle = '#8f8a85';
  for (let r = 0; r < 4; r++) {
    for (let x = 0; x < w;) {
      const len = (6 + hash(x + r * 31) * 26) * u;
      if (hash(x * 1.3 + r) > 0.25) c.fillRect(x, dash * (0.12 + r * 0.2), len, Math.max(1, 1.3 * u));
      x += len + (3 + hash(x * 0.7 + r * 5) * 9) * u;
    }
  }
  return m.c;
}

function slabFront(w, h) {
  return sprite(w, h, 0, 0, c => {
    c.fillStyle = PAL.white; c.fillRect(0, 0, w, h);
    lineScreen(c, 0, 0, w, h, {
      pitch: h / 15, step: 4, seed: 9, angle: Math.PI / 2, max: 0.75, wobbleLen: 120,
      tone: (x, y) => 0.16 + 0.5 * (y / h) ** 1.5 + 0.22 * fbm(x / 140, y / 9, 2),
    });
    c.strokeStyle = PAL.ink; c.lineWidth = 1; c.strokeRect(0.5, 0.5, w - 1, h - 1);
  });
}

export default {
  id: 'bottles', height: '238vh', bg: PAL.dark,
  theme(f) { return this.e < 0.5 * f.vh ? 'light' : 'dark'; },
  e: 0, lift: [0, 0, 0], hover: -1,

  build(root) {
    const stage = this.stage = el('div', 'stage', root);
    this.cv = el('canvas', 'fill', stage);
    this.cap = el('div', 'cap', root, { left: '61vw', top: '-7vh', width: 400 });
    this.cap.textContent = 'Three vessels wait upon the stone, each humming in a different key. The saint has come too far to leave without tasting one.';
    stage.addEventListener('click', ev => {
      const i = this.pick(ev.clientX / innerWidth, ev.clientY / innerHeight);
      if (i >= 0) nx.setFlavor(ORDER[i]);
    });
  },

  pick(px, py) {
    if (py < 0.02 || py > 0.72) return -1;
    let best = -1, d = 0.055;
    XS.forEach((x, i) => { if (Math.abs(px - x) < d) { d = Math.abs(px - x); best = i; } });
    return best;
  },

  resize() {
    const { w, h } = fit(this.cv), u = nx.u;
    this.band = band(w, Math.round(h * 0.82), u);
    this.bh = Math.min(432 * u, h * 0.54);
    this.spr = ORDER.map(k => bottleSprite(this.bh, FLAVORS[k].color, { deep: FLAVORS[k].deep, wr: 0.236 }));
    this.front = slabFront(Math.round(w * 0.86), Math.round(h * 0.115));
  },

  update(f) {
    const { ctx, w, h } = fit(this.cv), vh = f.vh, y = f.y, pin = PIN * vh;
    const e = this.e = y < 0 ? y : y < pin ? 0 : y - pin;   // scroll with the hold removed
    const up = Math.max(0, e);
    ctx.fillStyle = PAL.dark; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(this.band, 0, -up, w, h * 0.82);

    // slab: top face collapses as the view drops to eye level
    const tilt = 1 - smooth(-0.5 * vh, pin + 0.12 * vh, y);
    // slab and bottles rise into the line screen half as fast again as the page while the scene enters
    const fy = (0.64 + 0.5 * clamp(-e / vh, 0, 0.45)) * h - up, th = tilt * 0.15 * h, fh = h * 0.115;
    const x0 = w * 0.07, x1 = w * 0.93, inset = w * 0.115 * tilt;
    if (fy + fh > -10) {
      if (th > 1) {
        ctx.beginPath(); ctx.moveTo(x0, fy); ctx.lineTo(x0 + inset, fy - th); ctx.lineTo(x1 - inset, fy - th); ctx.lineTo(x1, fy); ctx.closePath();
        ctx.fillStyle = PAL.white; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.drawImage(this.front.c, x0, fy, x1 - x0, fh);
    }

    // bottles: the outer two hover, the chosen flavour lifts, leans and crackles; the hovered one rises to meet the cursor
    const p = f.pointer, live = y > -0.6 * vh && e < 0.28 * vh;
    const hov = this.hover = live ? this.pick(p.nx, p.ny) : -1;
    const base = fy - th * 0.5;
    ORDER.forEach((k, i) => {
      const sel = f.flavor.name === k;
      const want = REST[i] + (sel ? 0.014 : 0) + (hov === i ? 0.02 : 0);
      this.lift[i] = lerp(this.lift[i], want, 1 - Math.exp(-f.dt * 6));
      const bob = Math.sin(f.t * 1.3 + i * 2.1) * 0.004 * (sel || hov === i ? 1.6 : 0.6);
      const by = base - (this.lift[i] + bob + 0.004) * h;
      if (th > 2) { // contact shadow on the slab top
        ctx.fillStyle = `rgba(22,19,20,${Math.max(0.05, 0.18 - this.lift[i] * 1.3)})`;
        ctx.beginPath(); ctx.ellipse(XS[i] * w, base, this.bh * 0.085, th * 0.09, 0, 0, 6.283); ctx.fill();
      }
      drawSprite(ctx, this.spr[i], XS[i] * w, by, 1, sel ? Math.sin(f.t * 0.9) * 0.012 + 0.036 : LEAN[i]);
      if (sel && live) { // thin white static flickering round the chosen bottle's lower half
        const r = rng(3 + i * 7 + Math.floor(f.t * 7)), bh = this.bh;
        ctx.strokeStyle = PAL.white; ctx.lineWidth = 1.2 * nx.u; ctx.beginPath();
        for (let k = 0; k < 7; k++) {
          const sd = k % 2 ? 1 : -1, x0 = XS[i] * w + sd * bh * (0.13 + 0.05 * r()), y0 = by - bh * (0.03 + 0.27 * r());
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(x0 + sd * bh * 0.03, y0 + bh * 0.02 * (r() - 0.5), x0 + sd * bh * (0.03 + 0.06 * r()), y0 + bh * (0.03 + 0.07 * r()));
        }
        ctx.stroke();
      }
    });
    if (live && y > -0.35 * vh) nx.hud.cursor('Choose\nFlavor');
    this.stage.style.cursor = hov >= 0 ? 'pointer' : '';
    this.cap.style.transform = `translate3d(0, ${(-(y + vh) * 0.22).toFixed(1)}px, 0)`;
  },
};
