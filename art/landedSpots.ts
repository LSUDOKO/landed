import type { Gfx, P } from "./core";
import type { Film } from "./film";
import { sheet, stroke } from "./landedKit";
// SPOT DRAWINGS for the feature cards: each is a handful of single brush gestures, laid once,
// white on the page's black. One brush, one weight, the same dry lift at the end of every stroke,
// so the six read as a family. No fills: the brush line is the whole drawing.
const W = 640, H = 480, BW = 17;
const ring = (cx: number, cy: number, r: number, a0 = -2.2, turn = 6.7): P[] => Array.from({ length: 22 }, (_, i) => { const t = a0 + (i / 21) * turn; return [cx + Math.cos(t) * r * (1 + 0.03 * Math.sin(t * 2)), cy + Math.sin(t) * r] as P; });
const ln = (a: P, b: P, bow = 6): P[] => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [a, [mx - (dy / l) * bow, my + (dx / l) * bow], b]; };
type Spot = (g: Gfx) => void;
const S = (g: Gfx, pts: P[], seed: number, w = BW, dry = 0.11) => stroke(g, pts, w, seed, { dry, split: 0.55 });

// a paper plane coming in to land: the link, sent
const plane: Spot = (g) => {
  S(g, [[40, 250], [110, 330], [210, 372], [300, 356]], 1, 9, 0.3);                    // the air behind it
  S(g, ln([196, 118], [498, 262]), 2); S(g, ln([498, 262], [236, 352], -6), 3);
  S(g, [[196, 118], [276, 246], [236, 352]], 4); S(g, ln([276, 246], [498, 262], 3), 5, 11);
  S(g, ln([330, 420], [600, 414], 4), 6, 13, 0.2);                                       // the ground it lands on
};
// three offers, the longest one ticked: exchanges compared
const bars: Spot = (g) => {
  S(g, ln([96, 140], [470, 136], 5), 11, 26, 0.09); S(g, ln([96, 240], [356, 238], 4), 12, 26, 0.12); S(g, ln([96, 340], [270, 338], 4), 13, 26, 0.14);
  S(g, [[506, 138], [532, 168], [592, 96]], 14, 13);
};
// an envelope with a coin rising out of it: claimed with no wallet
const envelope: Spot = (g) => {
  S(g, [[124, 196], [122, 300], [124, 396], [142, 410], [320, 412], [498, 410], [516, 396], [518, 300], [516, 196]], 21); S(g, [[124, 196], [320, 318], [516, 196]], 22);
  S(g, ring(320, 122, 62), 23, 14); S(g, ln([320, 96], [320, 148], 0), 24, 10);
};
// a magnifying glass with a tick in it: the token checked
const glass: Spot = (g) => {
  S(g, ring(270, 206, 118), 31); S(g, ln([356, 296], [492, 428], 3), 32, 28, 0.08);
  S(g, [[212, 208], [254, 252], [330, 160]], 33, 14);
};
// a bell, ringing: the rate alert
const bell: Spot = (g) => {
  S(g, [[172, 350], [208, 306], [224, 216], [252, 138], [320, 104], [388, 138], [416, 216], [432, 306], [468, 350]], 41);
  S(g, ln([146, 354], [494, 352], 3), 42); S(g, [[284, 386], [320, 412], [356, 386]], 43, 13); S(g, ln([320, 62], [320, 100], 0), 44, 13);
  S(g, [[128, 140], [100, 196], [112, 254]], 45, 9, 0.25); S(g, [[512, 140], [540, 196], [528, 254]], 46, 9, 0.25);
};
// a pulse on a line: the value, live
const pulse: Spot = (g) => {
  S(g, [[40, 262], [150, 262], [196, 258], [226, 168], [262, 344], [304, 112], [348, 306], [384, 238], [440, 262], [560, 260]], 51, 15, 0.055);
  S(g, ring(586, 258, 15, 0, 6.6), 52, 12);
};
const mk = (name: string, s: Spot): Film => sheet(name, W, H, s);
export const spotPlane: Film = mk("landedSpotPlane", plane);
export const spotBars: Film = mk("landedSpotBars", bars);
export const spotEnvelope: Film = mk("landedSpotEnvelope", envelope);
export const spotGlass: Film = mk("landedSpotGlass", glass);
export const spotBell: Film = mk("landedSpotBell", bell);
export const spotPulse: Film = mk("landedSpotPulse", pulse);
