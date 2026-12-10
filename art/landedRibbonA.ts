import type { P } from "./core";
import type { Film } from "./film";
import { ribbon, sheet } from "./landedKit";
// The hook in the top-left corner: down from the top edge, round, and out through the left edge.
export const RIBBON_A: P[] = [[470, -40], [500, 90], [520, 220], [470, 370], [340, 500], [170, 590], [-40, 640]];
export const landedRibbonA: Film = sheet("landedRibbonA", 640, 720, (g) => ribbon(g, RIBBON_A, { seed: 21, n: 5, gap: 17, w: 12 }));
