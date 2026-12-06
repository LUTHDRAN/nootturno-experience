// The saint tumbling through the vortex (hair streaming up, cloak torn away on a sash) + the streaked ground under the funnel.
import { nx, mk } from '../core/nx.js';
import { rng, vnoise, lineScreen, toneOf } from '../core/ink.js';
import { figure } from './figure.js';
import { TUMBLE } from './vortex-saint-data.js';

/** Sprite of the tumbling saint: `h` px from hair tip to dangling foot; anchor = body centre (hair tip 0.506h above it). */
export function saintTumble(h, o = {}) {
  return figure(h, TUMBLE, o.pal, { pitch: o.pitch });
}

/** Ground strip layout: `horizon` = distance from the strip's top to the vanishing line, in viewport heights. */
export const GROUND = { horizon: 0.03, height: 0.52 };

/**
 * Static floor under the funnel (w x 0.52h): streaks radiating from a vanishing point at (cx, horizon) —
 * near-horizontal dashes far out left/right, a dense fan towards the viewer.
 */
export function bakeGround(w, h, cx) {
  const H = GROUND.height * h, k = w / 1440, yh = GROUND.horizon * h, r = rng(31);
  const t = mk(w, H, 0.5), tc = t.ctx;
  tc.strokeStyle = '#000'; tc.lineCap = 'round';
  for (let i = 0; i < 3000; i++) {
    const near = i % 3 === 0; // every third stroke belongs to the bright fan at the bottom edge
    const th = (r() - 0.5) * 2.6, t0 = near ? 1 + r() * 0.75 : 0.4 + Math.pow(r(), 1.3) * 1.1;
    // bearings clump into bundles; far streaks are sparse dashes, near ones long bristles
    if (r() > (near ? 0.5 : 0.04) + 0.7 * vnoise(th * 11, 1.7) ** 2) continue;
    const len = (0.02 + r() * (near ? 0.34 : 0.11)) * (0.35 + t0), sx = Math.sin(th) * w * 0.98, sy = Math.cos(th) * h / 3.1;
    tc.lineWidth = (1.4 + r() * (near ? 7 : 2.6) * Math.min(1.4, t0)) * k;
    tc.globalAlpha = near ? 0.75 + r() * 0.25 : 0.6 + r() * 0.4;
    tc.beginPath(); tc.moveTo(cx + sx * t0, yh + sy * t0); tc.lineTo(cx + sx * (t0 + len), yh + sy * (t0 + len)); tc.stroke();
  }
  const m = mk(w, H, Math.min(nx.dpr, 1.5));
  // same vertical line screen as the engraved panels: streaks break into rows of fine ticks
  lineScreen(m.ctx, 0, 0, w, H, { pitch: Math.max(3, 4.2 * k), step: 2, tone: toneOf(t), color: '#f4f1ea', min: 0.1, max: 0.9, wobble: 0.5, seed: 5 });
  return m;
}
