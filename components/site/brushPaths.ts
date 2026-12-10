// Centrelines of the brush art in public/art, copied from the art sources in /art. The pictures
// are static; these let a mask trace each stroke so it is revealed the way it was painted.
type P = [number, number];

/** Catmull-Rom through the points, as an SVG cubic path. */
export function toPath(pts: P[]): string {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export const RIBBON_A = { src: "/art/ribbon-a.webp", w: 640, h: 720, width: 130, strokes: [toPath([[470, -40], [500, 90], [520, 220], [470, 370], [340, 500], [170, 590], [-40, 640]])] };
export const RIBBON_B = { src: "/art/ribbon-b.webp", w: 740, h: 720, width: 130, strokes: [toPath([[60, 760], [50, 620], [70, 470], [130, 330], [240, 250], [340, 290], [370, 400], [360, 500], [410, 580], [490, 560], [560, 440], [650, 330], [780, 290]])] };

const K = 1.75, X0 = 70, BASE = 560;
const at = (pts: P[], dx: number): P[] => pts.map(([x, y]) => [X0 + (x + dx) * K, BASE + y * K]);
const L: P[] = [[-6, -30], [30, -84], [66, -190], [74, -238], [58, -260], [38, -232], [32, -150], [34, -44], [50, -8], [78, -12], [104, -46]];
const A: P[] = [[160, -92], [136, -110], [108, -92], [96, -50], [108, -14], [132, -10], [152, -42], [163, -104], [163, -46], [173, -12], [195, -12], [214, -46]];
const N1: P[] = [[218, -106], [221, -56], [221, -6]];
const N2: P[] = [[222, -48], [232, -84], [250, -104], [270, -90], [274, -38], [284, -10], [304, -12], [322, -46]];
const D: P[] = [[58, -92], [34, -110], [6, -92], [-6, -50], [6, -14], [30, -10], [50, -42], [61, -112], [67, -204], [72, -250], [62, -264], [56, -240], [60, -150], [61, -46], [71, -12], [93, -12], [112, -46]];
const E: P[] = [[-8, -38], [24, -60], [46, -86], [34, -108], [12, -90], [6, -48], [20, -14], [46, -10], [72, -28], [90, -46]];
const TAIL: P[] = [[84, -22], [124, -54], [184, -76], [262, -84], [338, -78]];
export const LOGO = { src: "/art/logo-full.webp", w: 1640, h: 680, width: 64, strokes: [at(L, 0), at(A, 0), at(N1, 0), at(N2, 0), at(D, 322), at(E, 434), at(D, 524), at(TAIL, 524)].map(toPath) };
