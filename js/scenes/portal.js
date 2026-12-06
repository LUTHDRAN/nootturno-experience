// The portal (3D, unframed). A hatched monolith with a huge red disc scrolls in, pins, and the camera
// drops from a flat telephoto view to a low wide one so the slab keystones and the ground appears.
import { el, fit, PAL, remap, lerp, ease } from '../core/nx.js';
import { THREE, renderTo, engraveMat, billboard } from '../core/gl.js';
import { saintPortal } from '../art/saint-cloak.js';
import { SLAB, slabCanvas, cloudCanvas } from '../art/portal-slab.js';

const PIN = 1.5;   // screens the stage stays pinned
const BODY = 1.85; // the saint's height; he stands well in front of the slab, so the wide lens enlarges him

function world(sc) {
  const S = new THREE.Scene();
  const tex = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };

  const slab = new THREE.Mesh(new THREE.PlaneGeometry(SLAB.w, SLAB.h),
    new THREE.MeshBasicMaterial({ map: tex(slabCanvas(1280)), transparent: true, alphaTest: 0.5 }));
  slab.position.set(0, SLAB.h / 2, 0); S.add(slab);

  // gray sky + cloud bank just behind the slab; the strip is widened over time to "uncover" it at far left
  const gs = new THREE.PlaneGeometry(1, 24); gs.translate(-0.5, 0, 0);
  sc.sky = new THREE.Mesh(gs, new THREE.MeshBasicMaterial({ color: PAL.gray }));
  sc.sky.position.set(-5.9, 16, -0.2); S.add(sc.sky);
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(6, 2), new THREE.MeshBasicMaterial({ map: tex(cloudCanvas()), alphaTest: 0.6, depthWrite: false }));
  cl.position.set(-8.6, 4.9, -0.1); cl.renderOrder = 2; S.add(cl);

  // ground: cream platform with rows of dashes running towards the camera
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(25, 42), engraveMat({
    base: '#f2edd9', ink: PAL.ink,
    body: /* glsl */ `
      float gx = vW.x * 3.1, id = floor(gx);
      float lx = abs(fract(gx + 0.22 * nxNoise(vec2(id * 3.1, vW.z * 0.8))) - 0.5);
      float rows = vW.z * 0.8 + nxHash(vec2(id, 2.0)), seg = fract(rows);
      float keep = step(nxHash(vec2(id, floor(rows))), 0.82);
      float lane = smoothstep(8.5, 4.5, abs(vW.x)) + (nxNoise(vW.xz * 0.6) - 0.5) * 0.8;
      float on = step(lx, 0.07 + 0.09 * nxNoise(vW.xz * 2.0)) * step(0.2, seg) * keep * step(0.5, lane) * step(1.3, vW.z);
      float foot = step(vW.z, 1.1) * step(abs(vW.x), 6.4) * step(0.25, nxNoise(vec2(vW.x * 10.0, vW.z * 2.0)) + (0.7 - vW.z));
      tone = 0.0;
      if (on + foot > 0.5) base = uInk;`,
  }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 19.5); S.add(ground);

  const spr = saintPortal(380);
  sc.saint = billboard(spr, (BODY * spr.h) / 380);
  sc.saint.material.depthTest = false; // the cloak's train is drawn below his feet and must not sink into the ground
  S.add(sc.saint);
  sc.cam = new THREE.PerspectiveCamera(14, 1.44, 0.5, 240);
  sc.scene = S;
}

export default {
  id: 'portal', height: `${(PIN + 1) * 100}vh`, bg: PAL.paper, theme: 'light',

  build(root) {
    const stage = el('div', 'stage', root);
    this.cv = el('canvas', 'abs', stage, { left: '9vw', top: '0', width: '83vw', height: '100%' });
    const c1 = el('div', 'cap', root, { left: '5vw', top: '142vh', width: 470, maxWidth: 'none' });
    c1.innerHTML = 'As he approaches the portal, the holy sound grows stronger, shaking him to the core.<br>Light begins to pulsate, inviting him closer.';
    const c2 = el('div', 'cap', root, { left: '62vw', top: '194vh', width: 480, maxWidth: 'none' });
    c2.textContent = 'He lays a hand on the burning circle. It gives like cloth — and something on the other side takes hold.';
    world(this);
  },

  resize() { fit(this.cv, 1.5); },

  update(f) {
    const { cam, saint } = this, sv = f.sv;
    const e = ease.io(remap(sv, -0.38, 0.12));   // tilt up as the stage arrives: disc slides down, slit appears
    const a = ease.io(remap(sv, 0.12, 0.95));    // telephoto -> low wide angle
    const x = remap(sv, 0.95, PIN + 1);          // slow drift for the rest of the pin and the exit
    const span = lerp(12.3, 13.6, a);            // world height covered at the slab
    const fov = lerp(lerp(12, 14, e), 50, a);
    const flat = lerp(2.45, 5.0, e);
    const camY = lerp(flat, 2.0, a) - x * 0.3, look = lerp(flat, 3.2, a) + x * 1.1;
    cam.fov = fov; cam.updateProjectionMatrix();
    cam.position.set(0, camY, span / (2 * Math.tan((fov * Math.PI) / 360)));
    cam.lookAt(0, look, 0);
    this.sky.scale.x = 0.01 + 0.45 * remap(sv, 0, 0.2) + 1.0 * remap(sv, 0.5, 1.0) + 1.6 * remap(sv, 1.0, PIN + 0.8);
    const walk = remap(sv, -1, PIN);
    saint.position.set(0.1, Math.abs(Math.sin(walk * 30)) * 0.03, lerp(5.9, 5.2, walk));
    renderTo(this.cv, this.scene, cam, null);
  },
};
