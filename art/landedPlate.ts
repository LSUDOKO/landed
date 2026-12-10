import { Gfx, rng, type Ctx, type Env, type P } from "./core";
import type { Film } from "./film";
import { INK_M } from "./landedKit";
import { smooth } from "./gallery";
// THE PLATE behind the hero: two people passing each other on a street at night, photographed
// on a slow shutter, black-and-white. Nobody is drawn sharp: each form is a smear along the
// direction it was walking, because the picture is about money in motion, not about faces.
// LIGHT: one street lamp, upper left, so the near shoulder and cap of each figure is the
// brightest thing and everything falls to black toward the right and the bottom.
type Form = { poly: P[]; v: number; dx: number; dy?: number };
const blob = (pts: P[]): P[] => smooth(pts, true, 10);
const oval = (cx: number, cy: number, rx: number, ry: number, tilt = 0): P[] => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2, x = Math.cos(t) * rx, y = Math.sin(t) * ry; return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)] as P; });
const band = (x0: number, x1: number, y: number, h: number, sag = 0): P[] => blob([[x0, y], [(x0 + x1) / 2, y - sag], [x1, y], [x1, y + h], [(x0 + x1) / 2, y + h - sag], [x0, y + h]]);
// left walker, seen from behind and to the side: pale cap, pale shirt, walking right-to-left
const LEFT: Form[] = [
  { poly: blob([[330, 640], [470, 590], [650, 590], [810, 650], [900, 780], [950, 1260], [190, 1260], [230, 800]]), v: 0.6, dx: 170, dy: -16 }, // shoulders and back
  { poly: oval(545, 420, 165, 205, 0.12), v: 0.34, dx: 200, dy: -20 },                       // head
  { poly: blob([[380, 300], [430, 200], [560, 160], [690, 210], [730, 310], [560, 290]]), v: 0.66, dx: 230, dy: -24 }, // cap crown
  { poly: band(360, 760, 318, 30, -6), v: 0.5, dx: 250, dy: -24 },                            // brim
  { poly: oval(520, 860, 150, 230, 0.2), v: 0.2, dx: 120, dy: -10 },                         // lamp light on the back
];
// right walker, nearer and darker, a striped top, walking left-to-right
const RIGHT: Form[] = [
  { poly: oval(1400, 500, 215, 250, -0.1), v: 0.36, dx: 230, dy: 22 },                        // head
  { poly: blob([[1180, 360], [1250, 250], [1400, 210], [1560, 250], [1630, 370], [1400, 330]]), v: 0.5, dx: 260, dy: 26 }, // cap
  { poly: blob([[1150, 800], [1300, 740], [1500, 740], [1680, 800], [1790, 950], [1830, 1260], [1040, 1260], [1070, 960]]), v: 0.15, dx: 190, dy: 18 }, // top
  ...[0, 1, 2, 3, 4, 5].map((i) => ({ poly: band(1090 - i * 8, 1770 + i * 10, 850 + i * 66, 18, 14), v: 0.24 - i * 0.022, dx: 270, dy: 26 })), // the stripes, dragged
  { poly: band(1200, 1610, 420, 30, 10), v: 0.46, dx: 270, dy: 26 }, { poly: band(1195, 1615, 492, 22, 10), v: 0.4, dx: 270, dy: 26 }, { poly: band(1205, 1600, 560, 22, 10), v: 0.3, dx: 250, dy: 24 }, // light raking the face
];
const smear = (g: Gfx, f: Form, seed: number) => {
  const c = g.cur, r = rng(seed), n = 26;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5, ox = t * f.dx + (r() - 0.5) * 12, oy = (f.dy ?? 0) * t + (r() - 0.5) * 6, a = (1 - Math.abs(t) * 1.5) * 2.4 / n;
    if (a <= 0) continue;
    c.globalAlpha = a * f.v; c.fillStyle = "#fff"; c.beginPath(); f.poly.forEach(([x, y], k) => (k ? c.lineTo(x + ox, y + oy) : c.moveTo(x + ox, y + oy))); c.closePath(); c.fill();
  }
  c.globalAlpha = 1; const xs = f.poly.map((p) => p[0]), ys = f.poly.map((p) => p[1]);
  g.touch(Math.min(...xs) - f.dx, Math.min(...ys) - 20, Math.max(...xs) + f.dx, Math.max(...ys) + 20);
};
export const drawPlate = (ctx: Ctx, _f: number, env: Env) => {
  ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, env.W, env.H);
  const g = new Gfx(ctx, env, 0, INK_M);
  g.group("plain", () => g.glow(560, 300, 620, "#ffffff", 0.07), { blend: "lighter" });           // the lamp's spill
  g.group("plain", () => LEFT.forEach((f, i) => smear(g, f, 10 + i)), { blend: "lighter", blur: 30 });
  g.group("plain", () => RIGHT.forEach((f, i) => smear(g, f, 40 + i)), { blend: "lighter", blur: 24 });
  // fall-off: the bottom and the far right drop back to black so words can sit on them
  const k = ctx; k.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const v = k.createLinearGradient(0, env.H * 0.55, 0, env.H); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.9)"); k.fillStyle = v; k.fillRect(0, 0, env.W, env.H);
  // film grain: fast stock pushed two stops
  const r = rng(7); k.fillStyle = "#fff";
  for (let i = 0; i < 26000; i++) { k.globalAlpha = 0.03 + r() * 0.07; k.fillRect(r() * env.W, r() * env.H, 1.4, 1.4); }
  k.fillStyle = "#000"; for (let i = 0; i < 16000; i++) { k.globalAlpha = 0.06 + r() * 0.1; k.fillRect(r() * env.W, r() * env.H, 1.4, 1.4); }
  k.globalAlpha = 1;
};
export const landedPlate: Film = { meta: { title: "landedPlate", W: 1920, H: 1200, fps: 30, bpm: 60, durationFrames: 1 }, assets: { images: {} }, shots: [{ id: "plate", start: 0, end: 1, draw: drawPlate }] };
