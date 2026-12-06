// Fixed interface chrome: logo, nav box, sound toggle, scroll thumb and the labelled cursor follower.
import { nx, el, SHOT, Q, clamp } from './nx.js';

const LOGO = /* html */ `
<svg class="emblem" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-linecap="round">
  <circle cx="50" cy="50" r="46" stroke-width="3.2"/>
  <circle cx="50" cy="50" r="39" stroke-width="1.4"/>
  ${Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * (1.08 + (i / 12) * 0.84), c = Math.cos(a), s = Math.sin(a);
    return `<path d="M${(50 + c * 21).toFixed(1)} ${(47 + s * 21).toFixed(1)}L${(50 + c * 36).toFixed(1)} ${(47 + s * 36).toFixed(1)}" stroke-width="1.6"/>`;
  }).join('')}
  <circle cx="50" cy="40" r="6.5" stroke-width="2.4"/>
  <path d="M36 80C37 60 43 49 50 49s13 11 14 31M43 80V66M57 80V66M50 56v24M28 80h44" stroke-width="2.4"/>
</svg>
<svg class="wordmark" viewBox="0 0 150 100" fill="currentColor">
  <text x="2" y="86" font-family="Sacramento, cursive" font-size="112">S</text>
  <text x="50" y="47" font-family="Sacramento, cursive" font-size="50">antoni</text>
  <text x="38" y="88" font-family="Sacramento, cursive" font-size="50">pirits</text>
</svg>`;

const SQUIGGLE = `<svg viewBox="0 0 60 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 6c4-6 7-6 11 0s7 6 11 0 7-6 11 0 7 6 11 0 7-6 11 0"/></svg>`;

export function buildHUD() {
  const hud = el('div', 'hud', document.body);
  const logo = el('a', 'logo', hud); logo.innerHTML = LOGO; logo.href = '#'; logo.setAttribute('aria-label', 'Santoni Spirits');
  logo.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); });

  const nav = el('nav', 'nav', hud);
  nav.innerHTML = `<b>Experience</b>${SQUIGGLE}<span>Collection</span>`;

  const snd = el('button', 'snd', hud);
  snd.setAttribute('aria-label', 'Toggle sound');
  snd.innerHTML = '<i></i><i></i><i></i><i></i>';
  let audio = null, on = false;
  snd.addEventListener('click', () => {
    on = !on;
    audio ||= makeHum();
    audio.ac.resume();
    audio.g.gain.setTargetAtTime(on ? 0.07 : 0, audio.ac.currentTime, 0.4);
    snd.classList.toggle('on', on);
  });

  const thumb = el('div', 'thumb', hud);
  const cur = el('div', 'cursor', document.body);
  const lab = el('span', '', cur);
  let cx = 0, cy = 0, label = null, shown = '';

  const api = {
    /** 'light' (paper under the logo) | 'dark' | 'red' | 'gray' */
    theme(name) { if (document.documentElement.dataset.theme !== name) document.documentElement.dataset.theme = name; },
    /** Label for the cursor follower this frame (e.g. 'Hold &\nMove'); scenes call it every frame while relevant. */
    cursor(text) { label = text; },
    update() {
      const p = nx.pointer;
      const tx = p.nx * nx.vw - 62 * nx.u, ty = p.ny * nx.vh + 50 * nx.u;
      const k = SHOT ? 1 : 1 - Math.exp(-nx.dt * 12);
      cx += (tx - cx) * k; cy += (ty - cy) * k;
      cur.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      if (label !== shown) {
        shown = label;
        cur.classList.toggle('big', !!label);
        if (label) lab.textContent = label;
      }
      cur.classList.toggle('down', p.down || Q.has('hold'));
      cur.style.opacity = p.seen || SHOT ? 1 : 0;
      label = null;
      const prog = nx.max > 0 ? clamp(nx.y / nx.max) : 0;
      thumb.style.transform = `translate3d(0, ${(prog * (nx.vh - 0.14 * nx.vh - 16 * nx.u)).toFixed(1)}px, 0)`;
    },
  };
  return api;
}

function makeHum() {
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const g = ac.createGain(); g.gain.value = 0;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
  lp.connect(g).connect(ac.destination);
  [[55, 'triangle', 0.5], [82.6, 'sine', 0.28], [110.4, 'sine', 0.16], [164.5, 'sine', 0.05]].forEach(([f, type, lvl]) => {
    const o = ac.createOscillator(), og = ac.createGain();
    o.type = type; o.frequency.value = f; og.gain.value = lvl;
    o.connect(og).connect(lp); o.start();
  });
  const lfo = ac.createOscillator(), lg = ac.createGain();
  lfo.frequency.value = 0.13; lg.gain.value = 120; lfo.connect(lg).connect(lp.frequency); lfo.start();
  return { ac, g };
}
