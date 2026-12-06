// Traced data for the pouring hand (trace px: 1000 px = 1 figure unit, origin = the grip point on the bottle axis).
import { px } from './pour-saint-data.js';

const AX = [0.816, -0.578], OUT = [0.578, 0.816];   // bottle axis at rest, and the normal towards its underside
/** Fingertip poking out from behind the bottle: c = point on the bottle's lower edge, L = length, hw = half width. */
const tip = (cx, cy, L, hw) => [[-hw + 2, -34], [-hw, 12], [-hw * 0.72, L - 9], [0, L], [hw * 0.72, L - 9], [hw, 12], [hw - 2, -34]]
  .map(([a, b]) => [cx + a * AX[0] + b * OUT[0], cy + a * AX[1] + b * OUT[1]]);
const TIPS = [[599, 558, 36, 26], [648, 523, 60, 30], [703, 484, 62, 30], [764, 441, 54, 27]];
const oval = (x, y, rx, ry, rot, w) => ({
  ink: Array.from({ length: 11 }, (_, i) => { const t = i * 0.6283, c = Math.cos(t) * rx, s = Math.sin(t) * ry; return [x + c * Math.cos(rot) - s * Math.sin(rot), y + c * Math.sin(rot) + s * Math.cos(rot)]; }),
  w, flat: 1, seg: 4,
});

/** Forearm, back of the hand and the fingertips: everything that sits behind the bottle. */
export const ARM = {
  box: [-1.52, -0.3, 0.26, 0.2],
  layers: px([
    ...TIPS.map(t => ({ fill: 'skin', seg: 3, line: 0.8, pts: tip(...t), shade: [['blob', t[0] + 14, t[1] + 4, 16, 22, 0.35]], shadeColor: 'ink' })),
    { fill: 'skin', seg: 2, line: 0.8, pts: [[-930, 212], [8, 156], [192, 145], [319, 150], [373, 164], [459, 202], [516, 206], [605, 232], [660, 300], [610, 400], [480, 430],
        [380, 425], [334, 416], [268, 359], [256, 338], [251, 318], [242, 312], [213, 316], [169, 332], [25, 366], [-930, 591]],
      shade: [['fold', [[-930, 600], [-400, 478], [25, 372], [205, 322]], 104, 0.8], ['fold', [[244, 300], [330, 337], [400, 349], [448, 360]], 24, 0.95],
        ['fold', [[262, 350], [298, 392], [334, 418]], 34, 0.55], ['blob', 486, 216, 36, 12, 0.28],
        ['blob', 232, 300, 30, 16, 0.5]], shadeColor: 'ink' },
    { ink: [[286, 250], [330, 262], [372, 290]], w: 2.2, color: '#8d877f' }, { ink: [[400, 196], [430, 212], [452, 236]], w: 2.2, color: '#8d877f' },
  ], 572, 413, 1000),
};

/** Thumb lying across the glass, nail towards the label. Its upper part merges into the hand, so only free edges are inked. */
export const THUMB = {
  box: [-0.18, -0.23, 0.15, 0.1],
  layers: px([
    { fill: 'skin', seg: 3, line: 0, pts: [[430, 322], [468, 384], [520, 430], [600, 470], [640, 481], [664, 484], [685, 476], [697, 458], [695, 438], [676, 405], [650, 378],
        [600, 318], [554, 284], [546, 250], [596, 238], [540, 216], [470, 208], [424, 262]],
      shade: [['fold', [[452, 352], [528, 424], [606, 462]], 20, 0.5], ['blob', 500, 300, 30, 20, 0.12]], shadeColor: 'ink' },
    { ink: [[436, 340], [470, 386], [520, 430], [600, 470], [644, 482]], w: 3.4 },
    { ink: [[640, 481], [664, 484], [685, 476], [697, 458], [695, 438], [676, 405], [650, 378], [600, 318], [556, 286]], w: 3 },
    { ink: [[550, 236], [541, 254], [553, 269], [549, 286]], w: 3.2 },
    oval(663, 447, 24, 18, -0.6, 2.6),
    { ink: [[574, 368], [581, 386], [577, 403]], w: 3 }, { ink: [[601, 366], [612, 384], [607, 402]], w: 3 },
    { ink: [[640, 412], [652, 418], [660, 430]], w: 1.6, color: '#8d877f' },
  ], 572, 413, 1000),
};
