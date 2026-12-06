// The saint seen from behind in his wind-blown cloak (stairs) and the tiny robed figure at the portal.
import { figure, SAINT } from './figure.js';
import { STRIDE, GUST, PORTAL } from './saint-cloak-data.js';

const POSES = { stride: STRIDE, gust: GUST };

/** Back view climbing the stair, cloak billowing right. h = body height px (crown to feet); opts: pal, pose ('stride' | 'gust'), pitch. */
export function saintCloak(h, o = {}) {
  return figure(h, POSES[o.pose] || STRIDE, withFold(o.pal), { pitch: o.pitch || Math.max(2.2, h * 0.0075) });
}

// The cloak's engraving is a darker tone of the cloth, not the near-black of its outlines.
function withFold(pal = {}, k = 0.5) {
  const C = { ...SAINT, ...pal }, n = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const a = n(C.robe), b = n(C.shade);
  return { ...pal, fold: pal.fold || `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})` };
}

/** Tiny figure before the portal (seen from behind, cloak trailing right). h = body height px; opts: pal, pitch. */
export function saintPortal(h, o = {}) {
  return figure(h, PORTAL, withFold(o.pal, 0.62), { pitch: o.pitch || Math.max(2.2, h * 0.024) });
}
