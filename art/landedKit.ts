import { Gfx, type Ctx, type Env, type Medium, type P } from "./core";
import type { Film } from "./film";
import { brush, type Brush } from "./sumiEKit";

// LANDED · white brush ink on black. Everything is painted the way sumi ink is really laid
// (dark ink, multiplied into white paper, so the dry-brush "flying white" is true to the
// medium), then the finished sheet is inverted once: the paper becomes the black of the page
// and the ink becomes white. The page lays these over its own black, so the black IS the page.
export const INK_M: Medium = { nib: 1, taper: 1, pressure: 1, retrace: false, wobble: 0, rough: 0 };

export const offset = (ctrl: P[], d: number): P[] => ctrl.map((p, i) => {
  const a = ctrl[Math.max(0, i - 1)], b = ctrl[Math.min(ctrl.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [p[0] - (dy / l) * d, p[1] + (dx / l) * d] as P;
});

// A rake of brushes dragged as one: `n` parallel strokes sharing a centreline, each its own
// brush with its own load, so the lines run dry at different places, as in the reference.
export const ribbon = (g: Gfx, ctrl: P[], o: { n?: number; gap?: number; w?: number; seed: number; dry?: number; load?: number }) => {
  const n = o.n ?? 5, gap = o.gap ?? 15, w = o.w ?? 11;
  for (let i = 0; i < n; i++) {
    const d = (i - (n - 1) / 2) * gap;
    brush(g, { ctrl: offset(ctrl, d), w: w * (i === 0 || i === n - 1 ? 1.25 : 1), press: [[0, 0.9], [0.5, 1], [1, 0.85]], ink: 1, load: (o.load ?? 1.15) * (0.85 + 0.3 * ((i * 37) % 5) / 4), dry: o.dry ?? 0.05, split: 0.35, bleed: 0, seed: o.seed + i * 11 });
  }
};
export const stroke = (g: Gfx, ctrl: P[], w: number, seed: number, o: Partial<Brush> = {}) =>
  brush(g, { ctrl, w, press: [[0, 0.75], [0.12, 1], [0.85, 0.95], [1, 0.55]], ink: 1, load: 1.1, dry: 0.09, split: 0.4, bleed: 0, seed, ...o });

export const sheet = (title: string, W: number, H: number, draw: (g: Gfx, env: Env) => void): Film => ({
  meta: { title, W, H, fps: 30, bpm: 60, durationFrames: 1 },
  assets: { images: {} },
  shots: [{ id: title, start: 0, end: 1, draw: (ctx: Ctx, _f: number, env: Env) => {
    ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, env.W, env.H);
    draw(new Gfx(ctx, env, 0, INK_M), env);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "difference"; ctx.globalAlpha = 1; ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, Math.round(env.W * env.scale), Math.round(env.H * env.scale)); ctx.globalCompositeOperation = "source-over";
  } }],
});
