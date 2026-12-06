// Temple: red title band with tumbling debris; the camera cranes down onto a round white colonnade,
// the saint walks in towards the red doorway, and the floor dissolves in line screen into the dark.
import { el, fit, PAL } from '../core/nx.js';
import { renderTo, billboard } from '../core/gl.js';
import { sprite, drawSprite } from '../core/ink.js';
import { dissolve } from '../core/dissolve.js';
import { saintTrain } from '../art/saint-train.js';
import { drawTitle, titleHeight } from '../art/title.js';
import { buildTemple } from '../art/temple-world.js';
import { chip, streaks, dash } from '../art/ruins-debris.js';

// Story time `rs` is measured in screens of the reference recording: 0 = stage pins, END = it lets go.
const K = 1.28, END = 2.35, TOTAL = 1 + K * END;
const story = sv => (sv < 0 ? sv : Math.min(END, sv / K));

/** Smooth curve through (xs, ys), clamped at both ends. */
function curve(xs, ys) {
  const n = xs.length - 1;
  const m = i => (ys[Math.min(n, i + 1)] - ys[Math.max(0, i - 1)]) / (xs[Math.min(n, i + 1)] - xs[Math.max(0, i - 1)]);
  return x => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n]) return ys[n];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m(i + 1);
  };
}
// camera: starts above the roof, sinks towards the floor while looking further down (PITCH, radians) and easing forward
const CAM_Y = curve([-1, 0, 0.6, 1.15, 1.45, 1.75, END], [21.9, 14.6, 9.9, 5.5, 4.5, 3.7, 2.8]);
const CAM_Z = curve([-1, 0, 1.15, 1.75, END], [4.2, 4.2, 1.8, 1.2, 0.4]);
const TAN_FOV = Math.tan(20 * Math.PI / 180); // half of the camera's 40° vertical field of view
const PITCH = curve([-1, 0.6, 1.15, 1.45, 1.75, END], [0.03, 0.03, 0.087, 0.174, 0.196, 0.2]);
// Seen from high up the building is foreshortened: heights are squeezed towards the roof line (ENT_TOP)
// by SQUASH, which relaxes to 1 as the camera comes down to eye level.
const ENT_TOP = 9.5;
const SQUASH = curve([-1, 0.5, 0.78, 1.15, 1.45, END], [0.74, 0.76, 0.81, 0.93, 1, 1]);
// saint: climbs into frame, then walks to the door
const SAINT_H = 4.4;
const SAINT_Y = curve([0.9, 1.15, 1.45, 1.75], [-4.2, -1.7, -0.45, 0.3]);
const SAINT_Z = curve([0.9, 1.15, 1.45, 1.75, END], [-7, -7.25, -8.13, -9.05, -13.4]);

// tumbling chips: x (vw), y at rs=0 (vh), rise (vh per rs), size (vw), seed, spin
const CHIPS = [
  [26, 42, 140, 15, 3, 1.1], [73, 33.5, 115, 10.5, 5, -0.8], [29, 16, 85, 7, 8, 0.6], [64, 5.5, 100, 5.5, 12, -1.3],
  [68, 77, 62, 3.2, 17, 0.9], [30, 96, 60, 3.6, 21, -0.7], [86, 118, 125, 8, 9, 1], [11, 150, 150, 7, 2, 0.6],
];

export default {
  id: 'temple', height: `${Math.round(TOTAL * 100)}vh`, bg: PAL.red,
  theme: f => (f.sv > TOTAL - 0.42 ? 'dark' : story(f.sv) < 1.2 ? 'red' : 'light'),

  build(root) {
    const stage = el('div', 'stage', root);
    this.cv = el('canvas', 'fill', stage);
    this.ov = el('canvas', 'fill', stage);
    this.band = el('canvas', 'abs', root, { left: '0', bottom: '0', width: '100%', height: '66vh', zIndex: 3 });
    Object.assign(this, buildTemple());
    this.dashes = streaks(80, 23);
  },

  resize(nx) {
    fit(this.cv, 1.5);
    this.o = fit(this.ov, 1.5);
    const vw = nx.vw / 100, fl = nx.flavor;

    if (this.fl !== fl.name) {
      if (this.saint) { this.scene.remove(this.saint); this.saint.geometry.dispose(); this.saint.material.map.dispose(); this.saint.material.dispose(); }
      this.saint = billboard(saintTrain(640, { pal: { robe: fl.color, shade: fl.deep } }), SAINT_H * 1.24); // sprite box is 1.24 body heights tall
      this.saint.material.depthTest = false; // nearest thing in the scene; lets him rise through the floor line cleanly
      this.scene.add(this.saint);
      this.fl = fl.name;
    }
    const tw = 66 * vw, th = titleHeight(tw), pad = tw * 0.06;
    this.title = sprite(tw + pad * 2, th + pad * 2, tw / 2 + pad, pad, ctx => drawTitle(ctx, tw / 2 + pad, pad, tw, '#fff'));
    this.capH = tw / 6.15;
    if (this.vw === nx.vw && this.vh === nx.vh) return; // flavour change only: the rest is size-dependent
    this.vw = nx.vw; this.vh = nx.vh;
    this.chips = CHIPS.map(c => chip(c[3] * vw, c[4], { round: true, tone: 0.5, bias: -0.1 }));

    // exit band: white fringe closing over the floor, then the dark growing out of it
    const { ctx, w, h } = fit(this.band, 1.5);
    ctx.clearRect(0, 0, w, h);
    const ramp = (y, hh, color, seed, scale) => {
      ctx.save(); ctx.translate(0, y);
      dissolve(ctx, w, hh, { color, seed, pitch: 5.5 * nx.u, scale, spread: 1.15 });
      // a tight second pass guarantees a solid edge to butt the flat fill against
      ctx.translate(0, hh * 0.6);
      dissolve(ctx, w, hh * 0.4, { color, seed: seed + 4, pitch: 5.5 * nx.u, spread: 0.2 });
      ctx.fillStyle = color; ctx.fillRect(0, hh * 0.4 - 1, w, h);
      ctx.restore();
    };
    ramp(0, h * 0.22, PAL.white, 7, 0.8);
    ramp(h * 0.2, h * 0.6, PAL.dark, 3, 1.7);
  },

  update(f) {
    const { cv, cam, saint } = this, rs = story(f.sv), vh = f.vh, vw = f.vw / 100;
    const lag = Math.max(0, -f.y); // px the stage still sits below the viewport top

    const k = SQUASH(rs);
    cam.position.set(Math.sin(f.t * 0.23) * 0.08, ENT_TOP + (CAM_Y(rs) - ENT_TOP) / k, CAM_Z(rs));
    // the camera stays level and the frustum is shifted instead (keeps every column upright, as in a rising crane shot);
    // the same shift makes the picture behave like a fixed backdrop being uncovered while the stage scrolls in
    const tilt = Math.tan(PITCH(rs)) / TAN_FOV * cv.height / 2;
    cam.aspect = cv.width / cv.height; // renderTo() must not rebuild the projection after the squeeze below
    cam.setViewOffset(cv.width, cv.height, 0, lag * (cv.height / vh) + tilt, cv.width, cv.height);
    cam.projectionMatrix.elements[5] *= k;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    saint.scale.y = 1 / k;
    for (const m of this.mats) m.uniforms.uPitch.value = 5.5 * (cv.width / f.vw);
    saint.visible = rs > 0.9;
    saint.position.set(0.15, SAINT_Y(rs) + Math.abs(Math.sin(rs * 26)) * 0.07, SAINT_Z(rs));
    renderTo(cv, this.scene, cam, PAL.red);

    const { ctx, w, h } = this.o;
    ctx.clearRect(0, 0, w, h);
    const capTop = (0.255 - 0.63 * rs) * vh - lag;
    if (capTop > -this.title.h) drawSprite(ctx, this.title, 51.3 * vw, capTop - 0.435 * this.capH);
    CHIPS.forEach(([x, y0, v, s, , spin], i) => {
      const y = ((y0 - v * rs) / 100) * vh - lag;
      if (y > -s * vw && y < h + s * vw) drawSprite(ctx, this.chips[i], x * vw, y, 1, spin * (rs * 2.2 + f.t * 0.12));
    });
    ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineWidth = 0.4 * vw;
    ctx.beginPath();
    for (const d of this.dashes) {
      // falling grit: a tall field that drifts up at title speed and wraps
      const y = (((((d.y * 2.6 - rs * 0.6) % 2.6) + 2.6) % 2.6) - 0.3) * vh - lag;
      if (y < -60 || y > h + 60) continue;
      dash(ctx, (1 - d.x * d.x * 0.9) * w, y, d.len * 2.8 * vw, 2.2, 7 * vw, (f.t * d.sp * 0.35 + d.ph) % 1);
    }
    ctx.stroke();
  },
};
