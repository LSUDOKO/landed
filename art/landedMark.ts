import type { P } from "./core";
import type { Film } from "./film";
import { sheet, stroke } from "./landedKit";
// THE MARK: the wordmark's own "l" with the stroke it lands on, for icons and the nav.
const L: P[] = ([[-6, -30], [30, -84], [66, -190], [74, -238], [58, -260], [38, -232], [32, -150], [34, -44], [50, -8], [78, -12], [104, -46]] as P[]).map(([x, y]) => [190 + x * 1.32, 392 + y * 1.32] as P);
export const landedMark: Film = sheet("landedMark", 512, 512, (g) => {
  stroke(g, L, 34, 300, { dry: 0.05, load: 1.2 });
  stroke(g, [[96, 446], [220, 436], [330, 432], [424, 438]], 22, 91, { dry: 0.2, split: 0.7, press: [[0, 0.9], [0.5, 0.85], [1, 0.4]] });
});
