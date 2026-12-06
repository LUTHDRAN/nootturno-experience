// Desert stair to the monolith. A painted sky/dune backdrop sits behind a transparent 3D layer
// (stair slabs, monolith, portal disc, the saint); the panel pins while the camera trails him uphill.
import { el, fit, PAL, remap, lerp, ease } from '../core/nx.js';
import { THREE, renderTo, engraveMat, billboard } from '../core/gl.js';
import { spline } from '../core/ink.js';
import { saintCloak } from '../art/saint-cloak.js';
import { paintBackdrop, paintSphere, discCanvas } from '../art/stairs-backdrop.js';
import { paintFeet } from '../art/stairs-feet.js';

const TOP = 31, PIN = 1.3;       // panel top inside the section (vh); screens of pinned scroll
const RISE = 0.105, TREAD = 1;   // stair geometry (world units; the saint is 1.8 tall)
const PITCH = 0.06;              // camera looks slightly uphill
const BODY = 1.8;                // the saint's height, crown to feet

// stair centre line seen from above [x, z]; index 0 = the step the walk starts near
const LINE = spline([[-0.7, 7], [0, 0], [1, -5], [3.4, -11], [6.4, -18], [9, -26], [10.9, -34], [12, -40], [12.4, -46]], 24);
const CUM = [0];
for (let i = 1; i < LINE.length; i++) CUM.push(CUM[i - 1] + Math.hypot(LINE[i][0] - LINE[i - 1][0], LINE[i][1] - LINE[i - 1][1]));
const L0 = CUM[24], STEPS = Math.floor((CUM[CUM.length - 1] - L0) / TREAD);

/** Point on the stair centre line at step index i (fractional ok): {x, z, yaw}. */
function at(i) {
  const L = Math.max(0, Math.min(CUM[CUM.length - 1] - 0.01, L0 + i * TREAD));
  let k = 1; while (CUM[k] < L) k++;
  const t = (L - CUM[k - 1]) / (CUM[k] - CUM[k - 1] || 1), a = LINE[k - 1], b = LINE[k];
  return { x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), yaw: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) };
}

function slabGeo(w, d, th) {
  const r = d / 2, s = new THREE.Shape();
  s.absarc(-(w / 2 - r), 0, r, Math.PI / 2, Math.PI * 1.5, false);
  s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2, curveSegments: 10 });
  g.rotateX(Math.PI / 2); // lie flat: top face at y = 0
  return g;
}

function world(sc) {
  const S = new THREE.Scene();
  sc.mats = [];
  const keep = m => (sc.mats.push(m), m);
  // far risers would stack into a solid dark wedge (we look up the slope), so their hatching fades
  // with distance and each tread keeps only a thin lip line; near risers stay pencil-light and only
  // the patch under the saint is hatched dark (his cast shadow)
  sc.shadow = new THREE.Vector3();
  const stone = keep(engraveMat({
    base: '#f9f6ee', ink: '#3b3738', light: [-0.25, 0.95, -0.2], gamma: 1.3, gain: 0.7,
    uniforms: { uSaint: { value: sc.shadow } }, head: 'uniform vec3 uSaint;',
    body: /* glsl */ `
      float dist = distance(cameraPosition, vW);
      tone *= 1.0 - smoothstep(5.0, 15.0, dist);
      tone *= 0.55 + 0.75 * nxNoise(vec2(gl_FragCoord.x * 0.05, vW.y * 9.0));
      float under = uSaint.y - vW.y;
      float shd = (1.0 - smoothstep(0.55, 1.25, abs(vW.x - uSaint.x - 0.15))) * step(0.0, under) * (1.0 - smoothstep(0.1, 0.32, under)) * step(N.y, 0.5);
      tone = max(tone, shd * (0.55 + 0.35 * nxNoise(vec2(gl_FragCoord.x * 0.4, 1.0))));
      float lip = step(0.74, fract((vW.y - 0.035) / ${RISE.toFixed(3)})) * step(N.y, 0.5) * smoothstep(6.0, 11.0, dist);
      base = mix(base, uInk, lip * 0.85);`,
  }));
  const geo = slabGeo(2.55, 1.4, 0.6);
  for (let i = -7; i <= STEPS; i++) {
    const p = at(i), m = new THREE.Mesh(geo, stone);
    const j = Math.sin(i * 12.9898) * 43758.5453, rnd = j - Math.floor(j);
    m.position.set(p.x + (rnd - 0.5) * 0.22, i * RISE, p.z);
    m.rotation.y = p.yaw + (rnd - 0.5) * 0.07;
    m.scale.x = 0.94 + rnd * 0.16;
    S.add(m);
  }
  // twin-slab monolith on the top landing, portal disc at its foot
  const end = at(STEPS), by = STEPS * RISE;
  const mono = keep(engraveMat({
    base: '#f4f0e6', ink: '#3a3637', light: [-0.5, 0.4, 0.75], gamma: 1.4, gain: 1, bias: 0.13,
    body: `tone = clamp(tone + (nxNoise(vec2(gl_FragCoord.x * 0.09, gl_FragCoord.y * 0.012)) - 0.45) * 0.4, 0.0, 1.0);`,
  }));
  for (const [dx, hh] of [[-1.72, 11], [1.72, 11.5]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(3.2, hh, 1.6), mono);
    b.position.set(end.x + dx, by + hh / 2 - 0.3, end.z - 2.4); S.add(b);
  }
  const tex = new THREE.CanvasTexture(discCanvas());
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03 }));
  disc.position.set(end.x, by + 1.8, end.z - 1.4); S.add(disc);

  // two phases of the billowing cloak; update() fades the second in over the first as he climbs
  sc.saint = new THREE.Group();
  sc.poses = ['stride', 'gust'].map((pose, i) => {
    const spr = saintCloak(640, { pose }), b = billboard(spr, (BODY * spr.h) / 640);
    b.renderOrder = 10 + i; b.material.depthTest = false; sc.saint.add(b); // the hem hangs over the step's edge
    return b;
  });
  S.add(sc.saint);
  sc.cam = new THREE.PerspectiveCamera(34, 1.42, 0.1, 300);
  sc.scene = S;
}

export default {
  id: 'stairs', height: `${TOP + 100 + PIN * 100 + 14}vh`, bg: PAL.paper, theme: 'light',

  build(root) {
    const wrap = el('div', 'abs', root, { left: '0', top: `${TOP}vh`, width: '100%', height: `${100 + PIN * 100}vh` });
    const stage = el('div', 'stage', wrap);
    const panel = el('div', 'panel', stage, { left: '9.5vw', top: '0', width: '81.5vw', height: '100%' });
    this.back = el('canvas', 'fill', panel);
    this.cv = el('canvas', 'fill', panel);
    el('div', 'fill framed', panel).style.pointerEvents = 'none';

    this.sphere = el('canvas', 'abs', root, { left: '51vw', top: `${TOP - 24}vh`, width: '25vw', height: '25vw', zIndex: 4 });
    const cap = el('div', 'cap', root, { left: '8.5vw', top: `${TOP + 12}vh`, width: '37.5vw', maxWidth: 'none' });
    cap.textContent = 'An ominous structure stands before the saint. The humming sound seems to come from its direction. A vivid light shines through the circular portal at the base of the great monolith. Not completely believing it, the saint pauses for a moment to get his senses back.';
    const cap2 = el('div', 'cap', root, { left: '72.6vw', top: `${TOP + 100 + PIN * 100 - 41}vh`, width: '17.7vw', maxWidth: 'none' });
    cap2.innerHTML = 'He climbs on.<br>The stone hums underfoot.';
    this.feet = el('canvas', 'inset', root, { left: '58vw', top: `${TOP + 100 + PIN * 100 - 15}vh`, width: '35vw', height: '13.2vw' });
    world(this);
  },

  resize() {
    let c = fit(this.back); paintBackdrop(c.ctx, c.w, c.h);
    fit(this.cv, 1.5);
    c = fit(this.sphere); paintSphere(c.ctx, c.w);
    c = fit(this.feet); paintFeet(c.ctx, c.w, c.h);
    this.sphereMid = this.sphere.offsetTop + this.sphere.offsetHeight / 2;
  },

  update(f) {
    const { cv, cam, saint } = this;
    const tl = f.sv - TOP / 100;                       // screens since the panel pinned (negative while entering)
    // the sphere drifts a touch faster than the page so it slides across the panel edge
    this.sphere.style.transform = `translate3d(0, ${((this.sphereMid - f.y - f.vh / 2) * 0.1).toFixed(1)}px, 0)`;
    if (tl < -1.05 || tl > PIN + 1.05) return;

    const ci = 2.5 + 6.5 * ease.io(remap(tl, -0.25, PIN + 0.1)) + 1.2 * remap(tl, PIN, PIN + 1);   // camera's step
    const lead = 0.75 * remap(tl, 0.05, PIN) + 5.5 * ease.in(remap(tl, PIN - 0.25, PIN + 0.9));    // saint pulls ahead
    const si = ci + lead;
    const s = at(si), c = at(ci);
    const stride = Math.abs(Math.sin(si * Math.PI));
    saint.position.set(s.x - 0.3, si * RISE + 0.02 + stride * 0.035, s.z);
    saint.rotation.z = Math.sin(si * Math.PI) * 0.025;
    this.shadow.set(s.x - 0.3, Math.round(si) * RISE + 0.01, s.z);
    const gust = remap(tl, 0.62, 0.74);
    this.poses[1].material.opacity = gust; this.poses[1].visible = gust > 0; this.poses[0].visible = gust < 1;
    const cz = c.z + 4.27;
    // keep him left of centre however far ahead he gets on the curving path
    cam.position.set(s.x - 0.3 + 0.42 * ((cz - s.z) / 4.27), ci * RISE + lerp(0.98, 0.56, remap(tl, 0.05, PIN)), cz);
    cam.rotation.set(PITCH, 0, 0);

    const dpp = cv.width / cv.clientWidth;
    for (const m of this.mats) m.uniforms.uPitch.value = 5 * dpp * (f.vw / 1440);
    // far backdrop barely moves: a slight counter-drift sells the depth
    this.back.style.transform = `translate3d(${(-remap(tl, 0, PIN + 0.5) * 0.9).toFixed(2)}%, 0, 0) scale(1.03)`;
    renderTo(cv, this.scene, cam, null);
  },
};
