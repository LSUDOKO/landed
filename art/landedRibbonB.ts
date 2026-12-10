import type { P } from "./core";
import type { Film } from "./film";
import { ribbon, sheet } from "./landedKit";
// The squiggle in the bottom-right corner: up from the bottom edge, over a hump, a dip, out right.
export const RIBBON_B: P[] = [[60, 760], [50, 620], [70, 470], [130, 330], [240, 250], [340, 290], [370, 400], [360, 500], [410, 580], [490, 560], [560, 440], [650, 330], [780, 290]];
export const landedRibbonB: Film = sheet("landedRibbonB", 740, 720, (g) => ribbon(g, RIBBON_B, { seed: 57, n: 5, gap: 17, w: 12 }));
