// Hall of burning columns (3D). Pinned stage; the heat ramps from yellow/orange to pure red,
// the brown-eyed close-up scrolls across, then the saint walks in towards the altar.
import { el, fit, PAL, remap, smooth, lerp, ease } from '../core/nx.js';
import { THREE, renderTo, engraveMat, billboard } from '../core/gl.js';
import { saintPoncho } from '../art/saint-poncho.js';
import { drawEyes } from '../art/eyes.js';
import { bakeFeet, drawFeet } from '../art/hall-feet.js';

const CAP_Y = 9; // height of the column capitals
const PIN = 4.6; // viewport heights the stage stays pinned (560vh section - 100vh stage)
// The saint rides in camera space so he keeps his reference size: SAINT_D in front of the lens, where the
// frame is VIS world units tall; one figure unit (crown to the frame's bottom edge) spans 67.9% of it.
const SAINT_D = 5, VIS = 2 * SAINT_D * Math.tan(Math.PI / 9), UNIT = 0.679 * VIS, SAINT_PX = 640;

const ALTAR_Z = -36.5;

const HEAD = /* glsl */ `uniform float uHeat, uFlame; uniform vec2 uRes;
  const vec3 YEL = vec3(0.99, 0.84, 0.12), RED = vec3(0.9, 0.1, 0.05);`;
const HEAT = /* glsl */ `
  float sx = gl_FragCoord.x / uRes.x;
  vec3 hot = mix(vec3(0.97, 0.79, 0.12), vec3(0.95, 0.46, 0.05), smoothstep(0.05, 0.5, sx));
  hot = mix(hot, vec3(0.9, 0.1, 0.05), smoothstep(0.5, 0.95, sx));
  base = mix(hot, uBase, uHeat);`;

function world(sc) {
  const S = new THREE.Scene();
  const sh = sc.sh = { uHeat: { value: 0 }, uFlame: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) } };
  const mat = (o = {}) => engraveMat({ base: PAL.red, ink: PAL.dark, light: [-0.7, 0.35, 0.6], gamma: 1.25, gain: 1.15, ...o, uniforms: sh, head: HEAD, body: HEAT + (o.body || '') });
  sc.mats = [];
  const keep = m => (sc.mats.push(m), m);

  // column = lathe (base, shaft, capital) + abacus + a tapering plume that breaks into flame streaks
  const prof = [[0, 0], [0.98, 0], [0.98, 0.2], [0.8, 0.3], [0.88, 0.44], [0.7, 0.58], [0.6, 0.74], [0.52, 8.1], [0.6, 8.2], [0.54, 8.34], [0.6, 8.45], [0.98, 8.9], [1.02, CAP_Y], [0, CAP_Y]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const gCol = new THREE.LatheGeometry(prof, 28), gAb = new THREE.BoxGeometry(2.3, 0.32, 2.3);
  const gFl = new THREE.CylinderGeometry(0.05, 0.9, 22, 16, 1, true); gFl.translate(0, CAP_Y + 11.3, 0);
  const mCol = keep(mat()), mFl = keep(mat({
    side: THREE.DoubleSide,
    body: /* glsl */ `
      float cid = floor(gl_FragCoord.x / (uPitch * 0.5));
      if (vW.y > ${CAP_Y.toFixed(1)} + 0.3 + uFlame * (1.5 + 17.0 * pow(nxHash(vec2(cid, 1.7)), 2.2))) discard;
      base = mix(base, mix(RED, uBase, uHeat), 0.9 * smoothstep(${CAP_Y.toFixed(1)} + 1.0, ${CAP_Y.toFixed(1)} + 10.0, vW.y));
      tone = max(tone, 0.3);`,
  }));
  const col = (x, z, s = 1) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(gCol, mCol));
    const ab = new THREE.Mesh(gAb, mCol); ab.position.y = CAP_Y + 0.16; g.add(ab);
    g.add(new THREE.Mesh(gFl, mFl));
    g.position.set(x, 0, z); g.scale.setScalar(s); S.add(g);
  };
  for (let i = 0; i < 8; i++) {
    const z = 4 - i * 6.2;
    col(-3.6, z); col(3.6, z);
    col(-7.6 - (i % 2) * 0.8, z - 3.1, 1.12); col(7.6 + (i % 2) * 0.8, z - 3.1, 1.12);
    if (i % 2 === 0) { col(-12.5, z - 1.5, 1.3); col(12.5, z - 1.5, 1.3); }
  }

  // Back wall: a glowing blob with a streaky rim that swells with the heat until the whole wall burns red;
  // at the sides it stays a curtain of streaks hanging over the dark. The doorway is its brightest panel.
  const DOTS = /* glsl */ `(1.0 - uHeat) * 0.24 * step(0.66 - 0.3 * r2, nxNoise(gl_FragCoord.xy * vec2(1.0, 0.16)))`;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(9, 24), keep(mat({
    body: /* glsl */ `
      float r2 = 0.0, fr = step(0.466, abs(vUv.x - 0.5)) * step(abs(vUv.x - 0.5), 0.484);
      base = mix(mix(YEL, uBase, uHeat), uInk, fr * uHeat);
      ink = mix(vec3(0.86, 0.36, 0.04), uInk, uHeat); tone = ${DOTS};`,
  })));
  door.position.set(0, 12, -47); S.add(door);
  const drape = new THREE.Mesh(new THREE.PlaneGeometry(150, 52), keep(mat({
    body: /* glsl */ `
      float cid = floor(gl_FragCoord.x / (uPitch * 0.5)), h1 = nxHash(vec2(cid, 5.1)), h2 = nxHash(vec2(cid, 9.3));
      float grow = smoothstep(0.0, 0.85, uHeat), ax = abs(vW.x);
      vec2 e = vec2(vW.x / mix(58.0, 170.0, grow), max(vW.y - 1.0, 0.0) / mix(20.0 + 16.0 * uFlame, 130.0, grow));
      float r2 = dot(e, e) * (1.0 + 1.7 * h2 * h2);
      if (r2 > 1.0) discard;
      if (vW.y < (1.5 + 9.0 * h1 * h1) * smoothstep(5.0, 15.0, ax) * uHeat + 17.0 * h1 * smoothstep(18.0, 50.0, ax)) discard;
      vec3 glow = mix(mix(YEL, vec3(0.96, 0.46, 0.05), smoothstep(0.2, 0.62, r2)), RED, smoothstep(0.62, 1.0, r2));
      base = mix(glow, uBase, uHeat);
      ink = mix(vec3(0.84, 0.27, 0.03), uInk, uHeat); tone = ${DOTS};`,
  })));
  drape.position.set(0, 25, -49); S.add(drape);

  // Floor: a red pool spreading from the altar; its rim frays into radial strokes and the rest stays dark.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), keep(mat({
    body: /* glsl */ `
      vec2 v = vec2(vW.x * 0.62, vW.z - ${ALTAR_Z.toFixed(1)});
      float a = atan(v.x, v.y), d = length(v), fw = fwidth(a) * 240.0;
      float rim = 31.0 + 4.0 * nxNoise(vec2(a * 60.0, 2.0)) + 6.0 * nxNoise(vec2(a * 240.0, 7.0)) * (1.0 - smoothstep(0.25, 0.7, fw));
      float st = nxNoise(vec2(a * 420.0, d * 0.07)) * (1.0 - smoothstep(0.15, 0.4, fw));
      float cut = step(0.9 + 0.1 * (1.0 - smoothstep(0.03, 0.1, abs(a))) - 0.36 * smoothstep(rim * 0.5, rim, d), st);
      float spark = step(0.84, st) * (1.0 - smoothstep(rim, rim + 9.0, d));
      float red = mix((1.0 - cut) * step(d, rim), 1.0, spark) * step(-8.0, v.y);
      base = mix(uInk, uBase, uHeat * red); tone = 0.0;`,
  })));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -20); S.add(floor);

  // altar with the three bottles
  const altar = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 1.2), keep(mat({ gain: 1.6 }))); top.position.y = 1.15; altar.add(top);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 0.9), new THREE.MeshBasicMaterial({ color: PAL.dark })); skirt.position.y = 0.8; altar.add(skirt);
  [PAL.blue, PAL.green, PAL.lemon].forEach((c, i) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.95, 14), new THREE.MeshBasicMaterial({ color: c }));
    b.position.set((i - 1) * 0.42, 1.74, 0); altar.add(b);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.3, 10), new THREE.MeshBasicMaterial({ color: '#f4f1ea' }));
    cap.position.set((i - 1) * 0.42, 2.36, 0); altar.add(cap);
  });
  altar.position.set(0, 0, ALTAR_Z); altar.scale.setScalar(2); S.add(altar);

  const spr = saintPoncho(SAINT_PX);
  sc.saint = billboard(spr, UNIT * spr.h / SAINT_PX);
  sc.saint.material.depthTest = false; // always in front; columns must never slice him
  sc.cam = new THREE.PerspectiveCamera(40, 1.74, 0.1, 200);
  sc.cam.add(sc.saint); S.add(sc.cam);
  sc.scene = S;
}

export default {
  id: 'hall', height: '560vh', bg: PAL.dark, theme: 'dark',

  build(root) {
    const stage = el('div', 'stage', root);
    this.cv = el('canvas', 'fill', stage);
    const cap = el('div', 'cap', root, { left: '56vw', top: '118vh', width: '36vw', maxWidth: 'none' });
    cap.textContent = 'Beyond the portal the air burns without flame. A hall of columns hums with the holy sound, and every step draws the saint further into its glow.';
    this.eyes = el('canvas', 'inset', root, { left: '23vw', top: '235vh', width: '55vw', height: '20.5vw' });
    this.feet = el('canvas', 'inset', root, { left: '41.4vw', bottom: '-6.3vw', width: '34vw', height: '13.2vw' });
    world(this);
  },

  resize() {
    fit(this.cv, 1.5);
    let c = fit(this.eyes); drawEyes(c.ctx, c.w, c.h);
    c = fit(this.feet); this.ft = { ...c, L: bakeFeet(c.w, c.h) }; drawFeet(c.ctx, c.w, c.h, this.ft.L);
  },

  update(f) {
    const { cv, sh, cam, saint } = this, q = f.q;
    const enter = remap(f.sv, -1, 0.15);                 // stage sliding in from below
    const heat = smooth(0.12, 0.36, q);
    const rise = ease.out(remap(q, 0.58, 0.88)), out = Math.max(0, f.sv - PIN), stride = f.sv * 5.2;
    sh.uHeat.value = heat;
    sh.uFlame.value = lerp(0.5, 1, smooth(-0.8, 0.25, f.sv)) * (0.92 + 0.08 * Math.sin(f.t * 3.1));
    sh.uRes.value.set(cv.width, cv.height);
    for (const m of this.mats) m.uniforms.uPitch.value = 5.5 * (cv.width / f.vw);

    const cz = lerp(19, 10, ease.io(remap(q, 0.1, 1)));
    cam.position.set(Math.sin(f.t * 0.2) * 0.12, 2.7, cz);
    cam.lookAt(0, lerp(15, 4.4, ease.out(enter * 0.45 + smooth(0, 0.3, q) * 0.55)), -40);
    // he rises into the lower left, then sinks a little against the stage while it scrolls away
    saint.visible = q > 0.57;
    saint.position.set((0.305 - 0.5) * VIS * cam.aspect + Math.sin(stride) * 0.012,
      -VIS / 2 - (1 - rise) * 1.03 * UNIT - out * 0.14 * VIS + Math.abs(Math.sin(stride)) * 0.03, -SAINT_D);
    saint.rotation.z = Math.sin(stride) * 0.006;
    renderTo(cv, this.scene, cam, PAL.dark);
    if (this.ft && f.sv > PIN - 0.45) { const { ctx, w, h, L } = this.ft; drawFeet(ctx, w, h, L, f.sv * 7); }
  },
};
