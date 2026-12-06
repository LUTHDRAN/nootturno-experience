// The pour and the drink: one tall red panel on dark. Hand + bottle over a martini glass, the glass standing on
// the abacus of a giant capital, then the saint beside the shaft raising the glass while his robe takes the flavour.
import { el, fit, PAL, SHOT, nx, clamp, lerp, remap, smooth, ease } from '../core/nx.js';
import { hash, drawSprite } from '../core/ink.js';
import { POUR, GLASS, pourHand, drawPourer, mouthOf, drawGlass, drawStream } from '../art/pour-hand.js';
import { COL, paintCapital, paintSlab } from '../art/pour-column.js';
import { SAINT_W, saintFrontBody, glassFist, drawGlassArm, drinkProfile, sipHand, paintDrinkInset } from '../art/pour-saint.js';

// panel-local layout, design units
const PT = 40, PX = 137, PW = COL.W, CAP_Y = 994, SHAFT_Y = CAP_Y + COL.STEP_B, LEDGE_Y = SHAFT_Y + 650, PH = LEDGE_Y + 108;
const GRIP = [320, 443], RIM = [597, 604];
const BOT = { x: -20, y: 40, w: 820, h: 840 }, GLS = { x: 380, y: 230, w: 480, h: 790 };
// the saint's figure unit, body axis, and the line his figure is cut at (just above the ledge top)
const SAINT_H = 675, SAINT_X = 589, SAINT_Y = LEDGE_Y - 7;

export default {
  id: 'pour', height: PT + PH, bg: PAL.dark, theme: 'dark',
  fill: 0.86, level: 0.8, wipe: 0, keys: {},

  build(root) {
    // the red panel follows close under the bottles' slab, so this section rides up over the tail of their pinned stage
    root.style.marginTop = '-86vh';
    const panel = el('div', 'panel', root, { left: PX, top: PT, width: PW, height: PH, background: PAL.red });
    const cv = (b, z) => el('canvas', 'abs', panel, { left: b.x, top: b.y, width: b.w, height: b.h, zIndex: z });
    this.capital = cv({ x: 0, y: CAP_Y, w: PW, h: PH - CAP_Y }, 1);
    this.saint = cv({ x: SAINT_X - (SAINT_H * SAINT_W) / 2, y: SAINT_Y - SAINT_H, w: SAINT_H * SAINT_W, h: SAINT_H * 1.015 }, 2);
    this.ledge = cv({ x: 0, y: LEDGE_Y, w: PW, h: PH - LEDGE_Y }, 3);
    this.glass = cv(GLS, 4);
    this.bottle = cv(BOT, 5);
    this.inset = el('canvas', 'inset', root, { left: '68.1vw', top: PT + SHAFT_Y - 242, width: '23.7vw', height: 183 });
  },

  resize() {
    const u = nx.u, fl = nx.flavor;
    let c = fit(this.capital); paintCapital(c.ctx, PH - CAP_Y, u);
    c = fit(this.ledge); paintSlab(c.ctx, c.w, c.h, u, 11, { rule: 0.71, teeth: 7, end: 0, grain: 0.045 });
    c = fit(this.inset);
    this.bust = drinkProfile(c.h); this.sip = sipHand(c.h, fl);
    const h = SAINT_H * u;
    this.gold = saintFrontBody(h, undefined, 4.6 * u);
    this.tint = saintFrontBody(h, { robe: fl.color, shade: fl.deep }, 4.6 * u);
    this.fist = glassFist(h, fl);
    this.hand = pourHand(u);
    this.keys = {};
  },

  update(f) {
    const u = f.u, vh = f.vh, y = f.y, fl = f.flavor, hold = f.pointer.hold;
    const vp = v => (PT + v) * u - y;              // viewport y of a panel-local coordinate

    // --- pour -----------------------------------------------------------------------------------
    const pouring = vp(100) < vh && vp(CAP_Y) > vh * 0.3;
    const tilt = pouring ? ease.io(hold) * POUR.MAX : 0, flow = pouring ? remap(hold, 0.62, 1) : 0;
    if (pouring) nx.hud.cursor('Hold &\nPour');
    if (flow > 0) {
      this.fill = Math.min(1, this.fill + f.dt * 0.05 * flow);
      this.level = Math.max(0.42, this.level - f.dt * 0.03 * flow);
    }
    // While the panel is still entering, its contents trail behind its top edge (bottle 0.69x, glass 0.61x);
    // afterwards the bottle drifts a little faster than the page. T = panel top in the viewport, design units.
    const T = vp(0) / u, lag = clamp(T - 45, 0, 550) * clamp((vp(CAP_Y) - vh) / (0.15 * vh));
    const lift = lerp(Math.max(0.14 * (T - 45), -90), -0.31 * lag, smooth(-60, 160, T)) * u;
    this.bottle.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0)`;
    this.glass.style.transform = `translate3d(0, ${(-0.39 * lag * u).toFixed(1)}px, 0)`;
    let key = `${tilt.toFixed(3)}|${this.level.toFixed(3)}|${fl.name}`;
    if (key !== this.keys.b && vp(BOT.y) < vh && vp(BOT.y + BOT.h) > 0) {
      this.keys.b = key;
      const { ctx, w, h } = fit(this.bottle);
      ctx.clearRect(0, 0, w, h); ctx.scale(u, u);
      drawPourer(ctx, GRIP[0] - BOT.x, GRIP[1] - BOT.y, tilt, this.level, fl, this.hand);
    }
    key = flow > 0 ? `s${f.t}` : `${this.fill.toFixed(3)}|${fl.name}`;
    if (key !== this.keys.g && vp(GLS.y) < vh && vp(GLS.y + GLS.h) > 0) {
      this.keys.g = key;
      const { ctx, w, h } = fit(this.glass);
      ctx.clearRect(0, 0, w, h); ctx.scale(u, u);
      const gx = RIM[0] - GLS.x, gy = RIM[1] - GLS.y;
      if (flow > 0) {
        const [mx, my] = mouthOf(GRIP[0], GRIP[1] + lift / u, tilt);
        drawStream(ctx, mx - GLS.x, my - GLS.y + 0.39 * lag, gx + 16, gy + 14 + (1 - this.fill) * GLASS.D * 0.86, flow, fl, f.t);
      }
      drawGlass(ctx, gx, gy, this.fill, fl, flow * 2.5, f.t);
    }

    // --- the saint ------------------------------------------------------------------------------
    // He travels a third faster than the page until the ledge arrives, then sinks slowly behind it.
    const s = vp(SHAFT_Y) / u, off = s > 58 ? 0.33 * (s - 58) : 0.25 * (58 - s);
    this.saint.style.transform = `translate3d(0, ${(off * u).toFixed(1)}px, 0)`;
    const raise = 1 - smooth(80, 200, s);
    const want = clamp((1.087 * vh - vp(LEDGE_Y)) / (0.7 * vh));
    this.wipe = SHOT ? want : lerp(this.wipe, want, 1 - Math.exp(-f.dt * 2.6));
    key = `${this.wipe.toFixed(3)}|${raise.toFixed(2)}|${fl.name}`;
    if (key !== this.keys.s && vp(SAINT_Y - SAINT_H) + off * u < vh && vp(LEDGE_Y) > 0) {
      this.keys.s = key;
      const { ctx, w, h } = fit(this.saint), g = this.gold, H = SAINT_H * u;
      ctx.clearRect(0, 0, w, h);
      drawSprite(ctx, g, g.ax, g.ay);
      if (this.wipe > 0.004) {
        // the new colour climbs from the hem: a soft wavy front broken into engraved teeth
        const front = lerp(1.0, 0.28, this.wipe) * H, col = 4.6 * u, ph = this.wipe * 9;
        [[0, 0.3], [0.014, 0.45], [0.03, 1]].forEach(([d, a]) => {
          ctx.save(); ctx.beginPath();
          for (let x = 0, i = 0; x < w; x += col, i++) {
            const wave = 0.016 * Math.sin(x / H * 9 + ph) + 0.01 * Math.sin(x / H * 23 - ph * 1.7);
            ctx.rect(x, front + (wave + d - 0.035 * hash(i * 3.3) ** 3) * H, col + 0.5, h);
          }
          ctx.clip(); ctx.globalAlpha = a;
          drawSprite(ctx, this.tint, g.ax, g.ay);
          ctx.restore();
        });
      }
      ctx.translate(g.ax, g.ay); drawGlassArm(ctx, H, raise, this.fist);
    }
    const sip = clamp((400 - s) / 300);
    this.inset.style.transform = `translate3d(0, ${(0.6 * s * u).toFixed(1)}px, 0)`;
    key = `${sip.toFixed(2)}|${fl.name}`;
    if (key !== this.keys.i && s > -400 && s < 900) {
      this.keys.i = key;
      const { ctx, w, h } = fit(this.inset);
      paintDrinkInset(ctx, w, h, this.bust, this.sip, sip);
    }
  },
};
