// Scene loader + scroll loop. Scenes are plain objects (see README "Scene contract").
import { nx, el, clamp, Q, SHOT } from './nx.js';
import { buildHUD } from './hud.js';

const scenes = [];
let tgt = 0, cur = 0, lastSet = -1, lastT = 0;

function placeholder(id, err) {
  return {
    id, height: '60vh', theme: 'light',
    build(root) { root.innerHTML = `<p class="oops">scene “${id}” failed to load — ${String(err).slice(0, 160)}</p>`; },
  };
}

export async function start(list) {
  history.scrollRestoration = 'manual';
  const only = Q.get('only')?.split(',');
  const picked = list.filter(([id]) => !only || only.includes(id));
  // dev: ?only=lab-foo loads js/scenes/lab-foo.js even though it is not part of the story
  for (const id of only || []) if (!list.some(([i]) => i === id)) picked.push([id, () => import(`../scenes/${id}.js`)]);
  const mods = await Promise.all(picked.map(([id, load]) =>
    load().then(m => m.default, e => { console.error(`[nx] scene ${id}`, e); return placeholder(id, e); })));

  // canvas text does not trigger @font-face loading by itself
  const faces = ['900 20px "Cinzel"', '600 12px "Montserrat"', '700 20px "Noto Serif Display"', '20px "Sacramento"'];
  await Promise.race([Promise.all(faces.map(f => document.fonts.load(f, 'AΛ'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});

  nx.hud = buildHUD();
  const page = document.getElementById('page');
  mods.forEach((sc, i) => {
    sc.id ||= picked[i][0];
    const root = el('section', 'scene', page);
    root.id = 's-' + sc.id;
    root.style.height = typeof sc.height === 'number' ? `calc(${sc.height} * var(--u))` : sc.height;
    if (sc.bg) root.style.background = sc.bg;
    sc.root = root;
    try { sc.build?.(root, nx); } catch (e) { console.error(`[nx] build ${sc.id}`, e); }
    scenes.push(sc);
  });

  bindInput();
  measure();
  addEventListener('resize', debounce(measure, 150));
  document.fonts?.ready.then(measure);
  jumpFromQuery();
  window.__nx = { nx, scenes, ready: true, jump };
  nx.on('flavor', () => scenes.forEach(sc => safe(sc, 'resize')));
  requestAnimationFrame(tick);
}

function safe(sc, fn, a) {
  try { sc[fn]?.(a, nx); } catch (e) { if (!sc._warned) { sc._warned = 1; console.error(`[nx] ${fn} ${sc.id}`, e); } }
}

function measure() {
  nx.vw = document.documentElement.clientWidth;
  nx.vh = innerHeight;
  nx.u = nx.vw / 1440;
  nx.dpr = Math.min(devicePixelRatio || 1, 2);
  for (const sc of scenes) { sc.top = sc.root.offsetTop; sc.h = sc.root.offsetHeight; }
  nx.max = Math.max(0, document.documentElement.scrollHeight - nx.vh);
  for (const sc of scenes) safe(sc, 'resize', nx);
}

/** Jump to `off` % of a viewport height past the top of scene `id` (no smoothing). */
function jump(id, off = 0) {
  const sc = scenes.find(s => s.id === id);
  if (!sc) return false;
  const y = clamp(sc.top + (off / 100) * nx.vh, 0, nx.max);
  scrollTo(0, y); cur = tgt = y; lastSet = -1;
  return true;
}

function jumpFromQuery() {
  if (Q.has('s')) jump(Q.get('s'), +(Q.get('o') || 0));
  else if (Q.has('y')) { const y = clamp(+Q.get('y'), 0, nx.max); scrollTo(0, y); cur = tgt = y; }
}

function bindInput() {
  const p = nx.pointer;
  if (Q.has('px')) p.nx = +Q.get('px');
  if (Q.has('py')) p.ny = +Q.get('py');
  if (Q.has('hold')) p.hold = +Q.get('hold') || 1;
  p.x = p.nx * innerWidth; p.y = p.ny * innerHeight;
  addEventListener('pointermove', e => {
    p.x = e.clientX; p.y = e.clientY; p.nx = e.clientX / innerWidth; p.ny = e.clientY / innerHeight; p.seen = true;
  }, { passive: true });
  addEventListener('pointerdown', e => { if (e.button === 0) p.down = true; });
  addEventListener('pointerup', () => { p.down = false; });
  addEventListener('pointercancel', () => { p.down = false; });
  addEventListener('blur', () => { p.down = false; });
  addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    tgt = clamp(tgt + d, 0, nx.max);
  }, { passive: false });
}

function stepScroll(dt) {
  const sy = scrollY;
  if (lastSet >= 0 && Math.abs(sy - lastSet) > 2) { cur = tgt = sy; } // keyboard, drag or touch moved the page
  cur += (tgt - cur) * (1 - Math.exp(-dt * 9));
  if (Math.abs(tgt - cur) < 0.4) cur = tgt;
  if (Math.abs(cur - sy) > 0.3) scrollTo(0, cur);
  lastSet = scrollY;
  nx.y = lastSet;
}

function tick(now) {
  const t = now / 1000;
  nx.dt = Math.min(0.05, Math.max(0.001, t - lastT || 0.016));
  lastT = t; nx.t = t;
  stepScroll(nx.dt);
  const p = nx.pointer;
  if (!(SHOT && Q.has('hold'))) p.hold += ((p.down ? 1 : 0) - p.hold) * (1 - Math.exp(-nx.dt * 5));

  const { vh, y } = nx, probe = y + 44 * nx.u;
  for (const sc of scenes) {
    const ly = y - sc.top;
    if (ly > -vh * 1.3 && ly < sc.h + vh * 0.3) {
      const f = {
        y: ly, vh, vw: nx.vw, u: nx.u, t, dt: nx.dt, pointer: p, flavor: nx.flavor,
        p: clamp((ly + vh) / (sc.h + vh)),
        q: clamp(ly / Math.max(1, sc.h - vh)),
        sv: ly / vh, // screens scrolled past the section top (unclamped)
      };
      sc.active = true;
      safe(sc, 'update', f);
      if (probe >= sc.top && probe < sc.top + sc.h) nx.hud.theme(typeof sc.theme === 'function' ? sc.theme(f) : sc.theme || 'light');
    } else if (sc.active) { sc.active = false; safe(sc, 'sleep'); }
  }
  nx.hud.update();
  requestAnimationFrame(tick);
}

function debounce(fn, ms) { let h; return () => { clearTimeout(h); h = setTimeout(fn, ms); }; }
