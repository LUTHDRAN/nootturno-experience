// Shared state + tiny helpers. Everything else imports from here.

export const Q = new URLSearchParams(location.search);
export const SHOT = Q.has('shot');

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const remap = (v, a, b, c = 0, d = 1) => c + (d - c) * clamp((v - a) / (b - a));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = {
  in: t => t * t * t,
  out: t => 1 - Math.pow(1 - t, 3),
  io: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};

export const PAL = {
  paper: '#f2eee3', white: '#fbfaf5', ink: '#161314', dark: '#1b1819',
  red: '#e5100f', gray: '#837d76', grayDk: '#6d6761',
  gold: '#e8b62c', goldDk: '#b4871c', tan: '#d8bb6c',
  blue: '#44b4e8', green: '#5fe07a', lemon: '#f6e627', skin: '#f7f3ea',
};

export const FLAVORS = {
  blue: { name: 'blue', color: '#44b4e8', deep: '#1c79ab' },
  green: { name: 'green', color: '#5fe07a', deep: '#2b9a48' },
  yellow: { name: 'yellow', color: '#f6e627', deep: '#b3a208' },
};

/** `calc()` string for a length in design units (1u = 1px on a 1440px-wide viewport). */
export const U = n => `calc(${n} * var(--u))`;

/** Create an element. `style` values that are numbers are treated as design units. */
export function el(tag, cls, parent, style) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (style) for (const k in style) {
    const v = style[k];
    e.style[k] = typeof v === 'number' && k !== 'zIndex' && k !== 'opacity' ? U(v) : v;
  }
  if (parent) parent.appendChild(e);
  return e;
}

const listeners = {};

export const nx = {
  vw: 1440, vh: 828, u: 1, dpr: 1, t: 0, dt: 0.016, y: 0, max: 0,
  pointer: { x: 0, y: 0, nx: 0.673, ny: 0.605, down: false, hold: 0, seen: false },
  flavor: FLAVORS[Q.get('flavor')] || FLAVORS.blue,
  hud: null,
  on(ev, fn) { (listeners[ev] ||= []).push(fn); },
  emit(ev, data) { (listeners[ev] || []).forEach(fn => fn(data)); },
  setFlavor(name) {
    if (!FLAVORS[name] || nx.flavor === FLAVORS[name]) return;
    nx.flavor = FLAVORS[name];
    nx.emit('flavor', nx.flavor);
  },
};

/** Size a canvas backing store to its CSS box. Returns {w, h, dpr, ctx} in CSS px (ctx pre-scaled). */
export function fit(canvas, maxDpr = 2) {
  const dpr = Math.min(nx.dpr, maxDpr);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h, dpr, ctx };
}

/** Offscreen canvas of w×h CSS px at the given pixel ratio. */
export function mk(w, h, dpr = nx.dpr) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * dpr));
  c.height = Math.max(1, Math.round(h * dpr));
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  return { c, ctx, w, h, dpr };
}
