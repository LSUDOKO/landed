import type { P } from "./core";
import type { Film } from "./film";
import { sheet, stroke } from "./landedKit";
// "landed", written with one round brush, lifted and reloaded after every letter the way a sign
// painter works, so each letter ends a little dry and the joins overlap wet-on-dry.
const K = 1.75, X0 = 70, BASE = 560; // baseline y; x-height 105 K, ascender 250 K
const at = (pts: P[], dx: number): P[] => pts.map(([x, y]) => [X0 + (x + dx) * K, BASE + y * K] as P);
const L: P[] = [[-6, -30], [30, -84], [66, -190], [74, -238], [58, -260], [38, -232], [32, -150], [34, -44], [50, -8], [78, -12], [104, -46]];
const A: P[] = [[160, -92], [136, -110], [108, -92], [96, -50], [108, -14], [132, -10], [152, -42], [163, -104], [163, -46], [173, -12], [195, -12], [214, -46]];
const N1: P[] = [[218, -106], [221, -56], [221, -6]];
const N2: P[] = [[222, -48], [232, -84], [250, -104], [270, -90], [274, -38], [284, -10], [304, -12], [322, -46]];
const D: P[] = [[58, -92], [34, -110], [6, -92], [-6, -50], [6, -14], [30, -10], [50, -42], [61, -112], [67, -204], [72, -250], [62, -264], [56, -240], [60, -150], [61, -46], [71, -12], [93, -12], [112, -46]];
const E: P[] = [[-8, -38], [24, -60], [46, -86], [34, -108], [12, -90], [6, -48], [20, -14], [46, -10], [72, -28], [90, -46]];
const TAIL: P[] = [[84, -22], [124, -54], [184, -76], [262, -84], [338, -78]]; // the brush runs out of the last d
export const LOGO_STROKES: P[][] = [at(L, 0), at(A, 0), at(N1, 0), at(N2, 0), at(D, 322), at(E, 434), at(D, 524), at(TAIL, 524)];
export const landedLogo: Film = sheet("landedLogo", 1640, 680, (g) => LOGO_STROKES.forEach((s, i) => stroke(g, s, i === 7 ? 20 : 25, 300 + i * 17, i === 7 ? { dry: 0.16, load: 1.05, split: 0.7, press: [[0, 0.9], [0.5, 0.8], [1, 0.45]] } : { dry: 0.07, load: 1.12, split: 0.5 })));
