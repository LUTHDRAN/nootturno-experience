// One shared WebGL renderer. 3D panels render into it and are copied to their own 2D canvas,
// so every panel stays an ordinary DOM element (z-order, sticky and scrolling just work).
import * as THREE from '../vendor/three.module.min.js';
export { THREE };

THREE.ColorManagement.enabled = false; // hex in == hex out, same as the 2D canvases

let R = null, gw = 0, gh = 0;

export function renderer() {
  if (!R) {
    R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    R.outputColorSpace = THREE.LinearSRGBColorSpace;
    R.setPixelRatio(1);
    R.autoClear = false;
  }
  return R;
}

/**
 * Render `scene` into the 2D canvas `target` at its backing-store resolution.
 * clear: hex colour for an opaque background, or null/undefined for transparent.
 */
export function renderTo(target, scene, camera, clear) {
  const r = renderer(), w = target.width, h = target.height;
  if (w < 2 || h < 2) return;
  if (w > gw || h > gh) { gw = Math.max(gw, w); gh = Math.max(gh, h); r.setSize(gw, gh, false); }
  r.setViewport(0, 0, w, h);
  r.setScissor(0, 0, w, h);
  r.setScissorTest(true);
  r.setClearColor(clear ?? 0x000000, clear == null ? 0 : 1);
  r.clear(true, true, true);
  if (camera.isPerspectiveCamera && Math.abs(camera.aspect - w / h) > 1e-4) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  r.render(scene, camera);
  const ctx = target.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(r.domElement, 0, gh - h, w, h, 0, 0, w, h);
}

/** GLSL: screen-space engraving lines. tone 0 = bare paper, 1 = solid ink. */
export const LINES_GLSL = /* glsl */ `
float nxHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nxNoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(nxHash(i), nxHash(i + vec2(1, 0)), f.x), mix(nxHash(i + vec2(0, 1)), nxHash(i + vec2(1, 1)), f.x), f.y);
}
float nxLines(vec2 fc, float tone, float pitch){
  float wob = sin(fc.y * 0.021 + fc.x * 0.37) * 0.2 + sin(fc.y * 0.058 + fc.x * 0.11) * 0.07;
  float u = abs(fract(fc.x / pitch + wob) - 0.5) * 2.0;
  float aa = 1.5 / pitch;
  return (1.0 - smoothstep(tone - aa, tone + aa, u)) * step(0.02, tone);
}`;

const VERT = /* glsl */ `
varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main(){
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(transpose(inverse(modelMatrix))) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/**
 * Engraved material: flat `base` colour with `ink` lines whose thickness follows the shading.
 * opts: base, ink, light [x,y,z] (world), pitch (device px), gain, bias, gamma, side, transparent,
 *       uniforms {name: {value}}, head (GLSL declarations), body (GLSL run before the lines are drawn;
 *       may edit `tone`, `base`, `ink`, `alpha`, `pitch`, or `discard`).
 */
export function engraveMat(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: new THREE.Color(o.base ?? '#fbfaf5') },
      uInk: { value: new THREE.Color(o.ink ?? '#161314') },
      uLight: { value: new THREE.Vector3(...(o.light ?? [-0.55, 0.75, 0.6])).normalize() },
      uPitch: { value: o.pitch ?? 5 },
      uGain: { value: o.gain ?? 1 },
      uBias: { value: o.bias ?? 0 },
      uGamma: { value: o.gamma ?? 1.5 },
      ...(o.uniforms || {}),
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
uniform vec3 uBase, uInk, uLight; uniform float uPitch, uGain, uBias, uGamma;
varying vec3 vN; varying vec3 vW; varying vec2 vUv;
${LINES_GLSL}
${o.head || ''}
void main(){
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  float lam = dot(N, uLight) * 0.5 + 0.5;
  float tone = clamp(pow(1.0 - lam, uGamma) * uGain + uBias, 0.0, 1.0);
  vec3 base = uBase; vec3 ink = uInk; float alpha = 1.0; float pitch = uPitch;
  ${o.body || ''}
  float k = nxLines(gl_FragCoord.xy, tone, pitch);
  gl_FragColor = vec4(mix(base, ink, k), alpha);
}`,
    side: o.side ?? THREE.FrontSide,
    transparent: !!o.transparent,
  });
}

/** Unlit cut-out billboard material for a baked 2D sprite canvas. */
export function spriteMat(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03, depthWrite: false, side: THREE.DoubleSide });
}

/** Plane mesh for a baked sprite, `height` world units tall, origin at the sprite's anchor. */
export function billboard(spr, height) {
  const k = height / spr.h, w = spr.w * k;
  const g = new THREE.PlaneGeometry(w, height);
  g.translate(w / 2 - spr.ax * k, spr.ay * k - height / 2, 0);
  const m = new THREE.Mesh(g, spriteMat(spr.c));
  m.renderOrder = 10;
  return m;
}
