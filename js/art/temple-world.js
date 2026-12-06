// Round colonnade (3D): ring wall with a red doorway and open bays, two rows of lathe columns,
// a cracked entablature ring and a hatched floor disc. The far doorway sits at (0, 0, -R).
import { PAL } from '../core/nx.js';
import { THREE, engraveMat } from '../core/gl.js';

export const R = 17.6, H = 7;
const RW = 18.5, RI = 16.6, RO = 18.6;                // wall, entablature inner / outer faces
const A0 = 0.16, A1 = 0.32, DA = 0.125;               // column angles: ±A0, then A1 + k·DA

// Doorway = rounded rectangle; the bays beside it and one far bay are open to the red beyond,
// the others are shallow round-headed recesses that a back row of smaller columns stands in.
const WALL = /* glsl */ `
  float a = abs(atan(vW.x, -vW.z)), y = vW.y, s = a * ${RW.toFixed(1)};
  vec2 dq = vec2(s - 1.55, y - 6.1);
  float dd = (dq.x > 0.0 && dq.y > 0.0 ? length(dq) : max(dq.x, dq.y)) - 0.55;
  if (dd < 0.0) discard;
  float ac = a < ${A1} ? ${(A0 + A1) / 2} : ${A1} + ${DA} * (floor((a - ${A1}) / ${DA}) + 0.5);
  float hw = a < ${A1} ? 0.5 : 0.42, sx = abs(a - ac) * ${RW.toFixed(1)}, ay = 6.15 - hw;
  float d = y < ay ? sx : length(vec2(sx, y - ay));
  bool open = a < ${A1} || (a > 0.57 && a < 0.695);
  if (d < hw && open) discard;
  tone = d < hw ? 0.34 : 0.0;
  if (dd < 0.05 || (open && d - hw < 0.04) || y < 0.05) tone = 1.0;
  else if (abs(d - hw) < 0.03) tone = 0.75;`;

// Mostly flat skyline with a few bites, hatched dents and masonry cracks (Voronoi cell edges).
const HEAD = /* glsl */ `
float vor(vec2 p){
  vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    float d = length(g + vec2(nxHash(i + g), nxHash(i + g + 7.7)) - f);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return b - a;
}`;
const ENT = /* glsl */ `
  vec2 p = vec2(atan(vW.x, -vW.z) * 16.5 + floor(length(vW.xz) + 0.5) * 3.7, vW.y);
  float edge = 9.5 + 0.3 * nxNoise(vec2(p.x * 0.5, 2.0)) + 0.14 * nxNoise(vec2(p.x * 2.3, 4.0))
    - 0.9 * smoothstep(0.66, 0.78, nxNoise(vec2(p.x * 0.33, 9.0)));
  if (vW.y > edge) discard;
  tone = max(0.0, tone - 0.05);
  float dent = nxNoise(p * vec2(0.42, 0.9) + 21.0);
  tone = max(tone, smoothstep(0.69, 0.74, dent) * (0.14 + 0.6 * nxNoise(p * 2.1 + 5.0)));
  bool crack = vor(p * vec2(0.24, 0.5)) < 0.009 && nxNoise(p * 0.3 + 50.0) > 0.5;
  if (crack || vW.y < 7.1 || edge - vW.y < 0.035) tone = 1.0;`;

// A band of straight tick rows across the middle of the floor; bare stone before and after it.
const FLOOR = /* glsl */ `
  float z = vW.z, rows = step(0.42, fract(z * 3.1));
  tone = 0.24 * rows * smoothstep(-14.1, -13.7, z) * (1.0 - smoothstep(-9.9, -9.5, z)) * step(0.25, nxNoise(vec2(vW.x * 0.9, floor(z * 3.1) * 3.7)));`;

export function buildTemple() {
  const S = new THREE.Scene(), mats = [];
  const mat = (o = {}) => {
    const m = engraveMat({ base: PAL.white, ink: PAL.ink, light: [-0.35, 0.5, 0.8], gamma: 1.7, gain: 1.2, ...o });
    mats.push(m);
    return m;
  };
  const add = (g, m) => { const x = new THREE.Mesh(g, m); S.add(x); return x; };

  const gWall = new THREE.CylinderGeometry(RW, RW, H, 160, 1, true); gWall.translate(0, H / 2, 0);
  add(gWall, mat({ side: THREE.DoubleSide, body: WALL }));

  const mEnt = mat({ side: THREE.DoubleSide, head: HEAD, body: ENT });
  for (const r of [RI, RO]) {
    const g = new THREE.CylinderGeometry(r, r, 3.4, 160, 1, true); g.translate(0, H - 0.05 + 1.7, 0);
    add(g, mEnt);
  }
  const ring = y => { const g = new THREE.RingGeometry(RI, RO, 160); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
  add(ring(9.1), mat());
  add(ring(H - 0.04), new THREE.MeshBasicMaterial({ color: PAL.ink, side: THREE.DoubleSide }));

  const gFloor = new THREE.CircleGeometry(RW, 96); gFloor.rotateX(-Math.PI / 2);
  add(gFloor, mat({ ink: '#57504e', body: FLOOR }));

  const prof = [[0, 0], [0.86, 0], [0.86, 0.2], [0.72, 0.28], [0.79, 0.43], [0.62, 0.57], [0.52, 0.7], [0.43, 5.86], [0.52, 5.94], [0.43, 6.03], [0.47, 6.18], [0.84, 6.6], [0.9, 6.7], [0, 6.7]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const gCol = new THREE.LatheGeometry(prof, 28), gAb = new THREE.BoxGeometry(1.86, 0.3, 1.86);
  // faint grey engraving on the shadow side of each shaft, dark only at the silhouette and under the base
  const mCol = mat({
    light: [-0.7, 0.35, 0.6], gamma: 2, gain: 0.5, bias: -0.04,
    body: `float rim = smoothstep(0.9, 0.98, 1.0 - abs(dot(N, normalize(cameraPosition - vW))));
      ink = mix(vec3(0.44, 0.41, 0.4), uInk, rim);
      tone = max(tone, 0.75 * rim);
      if (vW.y < 0.62) { tone = max(tone, 0.4); ink = uInk; }`,
  });
  const col = (a, r = R, k = 1) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(gCol, mCol));
    const ab = new THREE.Mesh(gAb, mCol); ab.position.y = H - 0.15; g.add(ab);
    g.position.set(r * Math.sin(a), 0, -r * Math.cos(a)); g.rotation.y = -a; g.scale.set(k * 0.92, k, k * 0.92);
    S.add(g);
  };
  for (const sgn of [-1, 1]) {
    col(sgn * A0);
    for (let k = 0; k < 9; k++) {
      col(sgn * (A1 + k * DA));
      if (k < 8 && k !== 2) col(sgn * (A1 + (k + 0.5) * DA), RW - 0.25, 0.8);
    }
  }
  return { scene: S, mats, cam: new THREE.PerspectiveCamera(40, 1.74, 0.1, 200) };
}
