// LANDED: the story around the product demo. Ink-brush line drawing on black, Landed's own look
// (brush wordmark, cream ink, one warm accent). Every mark is drawn on; nothing fades in from nothing.
// Opening (0-735): Arif in Singapore, the money that leaks on the way, Dewi in Jakarta, the title.
// Ending (735-1110): the money lands on Dewi's phone, then the end card with the official logos.
import { Ctx, Env, P, rng } from "./core";
import { Film } from "./film";
import { BRUSH, DISPLAY } from "./landedFonts";

const FPS = 30, DURATION = 1110;
const INK = "#f3efe6", DIM = "rgba(243,239,230,0.35)", ACC = "#f2b544", BG = "#0b0b0c", GECKO = "#8dc63f";

let fontsOn = false;
const fonts = () => {
  if (fontsOn) return; fontsOn = true;
  const g = globalThis as unknown as { FontFace?: new (f: string, s: ArrayBuffer, d?: Record<string, string>) => { load(): Promise<unknown> }; document?: { fonts: { add(f: unknown): void } } };
  if (!g.FontFace || !g.document) return;
  for (const [fam, b64] of [["LBrush", BRUSH], ["LDisplay", DISPLAY]] as const) {
    const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const f = new g.FontFace(fam, u8.buffer, { weight: "100 900" }); g.document.fonts.add(f); void f.load();
  }
};
fonts();

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = clamp(x); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const prog = (f: number, a: number, d: number) => ease((f - a) / d);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const even = (pts: P[], step = 6): P[] => {
  const out: P[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 1; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  return out;
};
const curve = (pts: P[], n = 14): P[] => {
  const out: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  out.push(pts[pts.length - 1]); return out;
};
/** A tapered ink stroke drawn on to fraction p: it swells in the middle and dries at both ends. */
const brush = (ctx: Ctx, raw: P[], p: number, w: number, col = INK, seed = 1) => {
  if (p <= 0) return;
  const pts = even(raw), r = rng(seed), n = Math.max(2, Math.floor(pts.length * clamp(p)));
  const wob = Array.from({ length: pts.length }, () => 0.82 + r() * 0.3);
  ctx.strokeStyle = col; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (let i = 1; i < n; i++) {
    const u = i / (pts.length - 1), taper = Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.92)) ** 0.55;
    ctx.lineWidth = Math.max(0.6, w * taper * wob[i]);
    ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
  }
};
const circ = (cx: number, cy: number, r: number, a0 = -Math.PI / 2, turns = 1.04): P[] => Array.from({ length: 40 }, (_, i) => { const a = a0 + (i / 39) * Math.PI * 2 * turns; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as P; });
const rect = (x: number, y: number, w: number, h: number): P[] => [[x, y + h], [x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const text = (ctx: Ctx, s: string, x: number, y: number, px: number, fam: "LBrush" | "LDisplay", col = INK, reveal = 1, align: CanvasTextAlign = "left", weight = 600) => {
  if (reveal <= 0) return;
  ctx.font = `${weight} ${px}px ${fam}, sans-serif`; ctx.textAlign = align; ctx.textBaseline = "alphabetic";
  const w = ctx.measureText(s).width, x0 = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  ctx.save(); ctx.beginPath(); ctx.rect(x0 - 10, y - px * 1.3, (w + 20) * clamp(reveal), px * 1.8); ctx.clip();
  ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore();
};
const img = (ctx: Ctx, env: Env, name: string, cx: number, cy: number, h: number, reveal = 1) => {
  const im = env.image?.(name) as (CanvasImageSource & { width: number; height: number }) | undefined;
  if (!im || reveal <= 0) return;
  const w = (im.width / im.height) * h;
  ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2, cy - h / 2 - 20, w * clamp(reveal), h + 40); ctx.clip();
  ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); ctx.restore();
};
const paper = (ctx: Ctx) => {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, 1920, 1080);
  const r = rng(7); ctx.fillStyle = "rgba(243,239,230,0.045)";
  for (let i = 0; i < 900; i++) ctx.fillRect(r() * 1920, r() * 1080, 1.4, 1.4);
};

/** A standing figure in ink: Arif (hard hat, hi-vis vest) or Dewi (hijab). Breath, sway, blink and the phone arm move. */
const person = (ctx: Ctx, f: number, x: number, ground: number, who: "arif" | "dewi", p: number, phoneUp: number, smile = 0, facing = -1) => {
  const breath = Math.sin(f / 22) * 3, sway = Math.sin(f / 37) * 2.5;
  const hip: P = [x + sway, ground - 250], neck: P = [x + sway * 1.6, ground - 470 + breath], head: P = [neck[0] + facing * 6, neck[1] - 62];
  const seg = (i: number) => clamp(p * 7 - i);
  brush(ctx, curve([hip, [x - 34, ground - 125], [x - 46, ground]]), seg(0), 15, INK, 11);
  brush(ctx, curve([hip, [x + 30, ground - 125], [x + 40, ground]]), seg(0), 15, INK, 12);
  brush(ctx, [[x - 76, ground], [x - 30, ground]], seg(1), 12, INK, 13); brush(ctx, [[x + 24, ground], [x + 72, ground]], seg(1), 12, INK, 14);
  if (who === "arif") {
    brush(ctx, curve([[neck[0] - 70, neck[1] + 30], [hip[0] - 62, hip[1] - 40], [hip[0] - 58, hip[1] + 10]]), seg(1), 13, INK, 15);
    brush(ctx, curve([[neck[0] + 70, neck[1] + 30], [hip[0] + 62, hip[1] - 40], [hip[0] + 58, hip[1] + 10]]), seg(1), 13, INK, 16);
    brush(ctx, [[hip[0] - 58, hip[1] + 10], [hip[0] + 58, hip[1] + 10]], seg(2), 12, INK, 17);
    brush(ctx, [[hip[0] - 54, hip[1] - 70], [hip[0] + 54, hip[1] - 70]], seg(2), 14, ACC, 18);
    brush(ctx, [[hip[0] - 50, hip[1] - 115], [hip[0] + 50, hip[1] - 115]], seg(2), 14, ACC, 19);
  } else {
    brush(ctx, curve([[neck[0] - 66, neck[1] + 34], [hip[0] - 70, hip[1]], [hip[0] - 84, ground - 70]]), seg(1), 13, INK, 15);
    brush(ctx, curve([[neck[0] + 66, neck[1] + 34], [hip[0] + 70, hip[1]], [hip[0] + 84, ground - 70]]), seg(1), 13, INK, 16);
    brush(ctx, curve([[hip[0] - 84, ground - 70], [hip[0], ground - 62], [hip[0] + 84, ground - 70]]), seg(2), 12, INK, 17);
  }
  const shL: P = [neck[0] - 62, neck[1] + 32], shR: P = [neck[0] + 62, neck[1] + 32];
  const hang = facing < 0 ? shR : shL, lift = facing < 0 ? shL : shR, dir = facing < 0 ? -1 : 1;
  brush(ctx, curve([hang, [hang[0] - dir * 20, hang[1] + 100], [hang[0] - dir * 8, hang[1] + 196]]), seg(3), 12, INK, 20);
  const handA: P = [lift[0] + dir * 10, lift[1] + 196], handB: P = [head[0] + dir * 74, head[1] + 44];
  const hand: P = [lerp(handA[0], handB[0], phoneUp), lerp(handA[1], handB[1], phoneUp)];
  const elbow: P = [lift[0] + dir * lerp(26, 44, phoneUp), lift[1] + lerp(104, 124, phoneUp)];
  brush(ctx, curve([lift, elbow, hand]), seg(3), 12, INK, 21);
  brush(ctx, rect(hand[0] - 18, hand[1] - 34, 36, 62), seg(4), 6, INK, 22);
  if (phoneUp > 0.6) { ctx.fillStyle = `rgba(242,181,68,${0.5 * clamp((phoneUp - 0.6) / 0.4)})`; ctx.fillRect(hand[0] - 13, hand[1] - 29, 26, 52); }
  brush(ctx, [neck, [neck[0], neck[1] - 20]], seg(4), 10, INK, 23);
  brush(ctx, circ(head[0], head[1], 46), seg(5), 10, INK, 24);
  if (who === "arif") {
    brush(ctx, curve([[head[0] - 58, head[1] - 14], [head[0] - 44, head[1] - 66], [head[0] + 4, head[1] - 80], [head[0] + 46, head[1] - 60], [head[0] + 56, head[1] - 14]]), seg(5), 13, ACC, 25);
    brush(ctx, [[head[0] - 74, head[1] - 12], [head[0] + 74, head[1] - 12]], seg(6), 12, ACC, 26);
  } else {
    brush(ctx, curve([[head[0] - 62, head[1] + 96], [head[0] - 64, head[1] - 10], [head[0] - 30, head[1] - 62], [head[0] + 30, head[1] - 62], [head[0] + 64, head[1] - 10], [head[0] + 62, head[1] + 96]]), seg(5), 12, INK, 25);
  }
  const blink = (f % 110) < 4 ? 0.2 : 1, ex = head[0] + dir * 16;
  if (seg(6) > 0.5) {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(ex, head[1] - 4, 4.5, 6 * blink, 0, 0, Math.PI * 2); ctx.fill();
    brush(ctx, curve([[ex - 12, head[1] + 22], [ex, head[1] + 22 + 10 * smile - 4 * (1 - smile)], [ex + 12, head[1] + 20 - 3 * smile]], 8), 1, 4, INK, 27);
  }
};

const marinaBay = (ctx: Ctx, f: number, a: number) => {
  const g = 860, p = (i: number) => prog(f, a + i * 9, 34);
  brush(ctx, [[60, g], [1860, g]], p(0), 6, DIM, 31);
  const r = rng(3); let x = 90;
  for (let i = 0; i < 9; i++) { const w = 50 + r() * 60, h = 120 + r() * 220; brush(ctx, rect(x, g - h, w, h), p(1 + i * 0.4), 4, DIM, 40 + i); x += w + 14 + r() * 20; if (x > 720) break; }
  for (let i = 0; i < 3; i++) {
    const bx = 860 + i * 120;
    brush(ctx, curve([[bx, g], [bx + 4, g - 200], [bx + 14, g - 400]], 6), p(3 + i), 8, INK, 60 + i);
    brush(ctx, curve([[bx + 70, g], [bx + 66, g - 200], [bx + 62, g - 400]], 6), p(3.5 + i), 8, INK, 63 + i);
  }
  brush(ctx, curve([[830, g - 420], [1000, g - 432], [1190, g - 428], [1250, g - 408]], 10), p(7), 10, INK, 70);
  brush(ctx, [[836, g - 404], [1240, g - 400]], p(7.6), 6, INK, 71);
  for (let i = 0; i < 6; i++) { const y = g + 40 + i * 30, sx = Math.sin((f + i * 20) / 18) * 16; brush(ctx, [[200 + i * 40 + sx, y], [800 + i * 70 + sx, y]], p(8 + i * 0.3), 3, DIM, 80 + i); }
};
const monas = (ctx: Ctx, f: number, a: number) => {
  const g = 860, cx = 1640, p = (i: number) => prog(f, a + i * 9, 34);
  brush(ctx, [[60, g], [1860, g]], p(0), 6, DIM, 131);
  brush(ctx, rect(cx - 190, g - 60, 380, 60), p(1), 8, INK, 132);
  brush(ctx, curve([[cx - 150, g - 60], [cx - 100, g - 110], [cx + 100, g - 110], [cx + 150, g - 60]], 8), p(2), 8, INK, 133);
  brush(ctx, [[cx - 22, g - 110], [cx - 12, g - 560]], p(3), 9, INK, 134);
  brush(ctx, [[cx + 22, g - 110], [cx + 12, g - 560]], p(3.4), 9, INK, 135);
  brush(ctx, rect(cx - 34, g - 590, 68, 30), p(4.2), 7, INK, 136);
  const fl = Math.sin(f / 6) * 6;
  brush(ctx, curve([[cx - 24, g - 590], [cx - 30 + fl, g - 640], [cx + fl * 0.5, g - 700], [cx + 30 - fl, g - 640], [cx + 24, g - 590]], 8), p(5), 9, ACC, 137);
  const r = rng(9); for (let i = 0; i < 7; i++) { const h = 80 + r() * 160, x = 1560 + i * 44; brush(ctx, rect(x, g - h, 34, h), p(6 + i * 0.3), 4, DIM, 140 + i); }
};

const A = (ctx: Ctx, f: number) => { // Singapore, payday
  paper(ctx);
  const push = 1 + f / 3000; ctx.save(); ctx.translate(960, 540); ctx.scale(push, push); ctx.translate(-960, -540);
  marinaBay(ctx, f, 0);
  person(ctx, f, 1560, 860, "arif", prog(f, 40, 90), prog(f, 150, 40));
  ctx.restore();
  text(ctx, "Singapore", 120, 170, 92, "LBrush", INK, prog(f, 20, 40));
  text(ctx, "Payday. Time to send money home.", 124, 236, 34, "LDisplay", DIM, prog(f, 70, 50), "left", 500);
};
const B = (ctx: Ctx, f: number) => { // the money crosses the sea, and leaks
  paper(ctx);
  const sg: P = [520, 300], jk: P = [1420, 760];
  brush(ctx, curve([[300, 60], [380, 160], [470, 250], [540, 330], [500, 360], [420, 300], [330, 200], [250, 90]]), prog(f, 0, 50), 5, DIM, 201);
  brush(ctx, curve([[1080, 820], [1250, 790], [1420, 800], [1600, 820], [1780, 850], [1600, 880], [1300, 870], [1100, 860]]), prog(f, 15, 50), 5, DIM, 202);
  ctx.fillStyle = INK; for (const [x, y] of [sg, jk]) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, 9 * prog(f, 30, 20)), 0, Math.PI * 2); ctx.fill(); }
  text(ctx, "Singapore", sg[0] + 26, sg[1] - 14, 46, "LBrush", INK, prog(f, 30, 30));
  text(ctx, "Jakarta", jk[0] - 190, jk[1] + 10, 46, "LBrush", INK, prog(f, 40, 30));
  const arcPts = curve([sg, [900, 300], [1250, 520], jk], 20);
  brush(ctx, arcPts, prog(f, 50, 60), 3, DIM, 203);
  const at = (t: number) => arcPts[Math.min(arcPts.length - 1, Math.floor(t * (arcPts.length - 1)))];
  const t = prog(f, 80, 150), [ex, ey] = at(t);
  if (f > 80) {
    const bob = Math.sin(f / 5) * 4;
    brush(ctx, rect(ex - 48, ey - 32 + bob, 96, 64), 1, 6, INK, 204);
    brush(ctx, [[ex - 48, ey - 32 + bob], [ex, ey + 4 + bob], [ex + 48, ey - 32 + bob]], 1, 5, INK, 205);
    text(ctx, `$${Math.round(200 - 14 * t)}`, ex, ey - 50 + bob, 40, "LDisplay", ACC, 1, "center", 700);
  }
  for (let i = 0; i < 7; i++) {
    const born = 100 + i * 18; if (f < born) continue;
    const k = (f - born) / FPS, j = at(prog(born, 80, 150)), a = clamp(1 - k / 1.6);
    if (a <= 0) continue;
    ctx.globalAlpha = a; brush(ctx, circ(j[0] + i * 6, j[1] + 30 + 300 * k * k, 16), 1, 4, ACC, 210 + i); ctx.globalAlpha = 1;
  }
  text(ctx, "fees hidden in the exchange rate", 760, 640, 40, "LBrush", ACC, prog(f, 150, 40));
  text(ctx, "Rp ???", jk[0] - 40, jk[1] + 90, 64, "LDisplay", INK, prog(f, 225, 30), "left", 700);
};
const C = (ctx: Ctx, f: number, env: Env) => { // Jakarta, waiting; then the title
  paper(ctx);
  monas(ctx, f, 0);
  person(ctx, f, 420, 860, "dewi", prog(f, 20, 80), prog(f, 90, 40) * 0.8, 0, 1);
  text(ctx, "Jakarta", 120, 170, 92, "LBrush", INK, prog(f, 10, 40));
  img(ctx, env, "logo", 980, 300, 170, prog(f, 110, 40));
  text(ctx, "Send dollars home as a link.", 980, 450, 40, "LDisplay", INK, prog(f, 140, 30), "center", 600);
  text(ctx, "See what lands before you send.", 980, 502, 40, "LDisplay", INK, prog(f, 160, 30), "center", 600);
};
const D = (ctx: Ctx, f: number) => { // it landed: the phone, close
  paper(ctx);
  const cx = 960, cy = 520, lift = (1 - prog(f, 0, 30)) * 120;
  brush(ctx, rect(cx - 210, cy - 380 + lift, 420, 760), prog(f, 0, 25), 10, INK, 301);
  brush(ctx, [[cx - 40, cy - 350 + lift], [cx + 40, cy - 350 + lift]], prog(f, 15, 10), 6, INK, 302);
  brush(ctx, curve([[cx - 300, cy + 560], [cx - 250, cy + 330], [cx - 215, cy + 200 + lift]]), prog(f, 5, 25), 14, INK, 303);
  brush(ctx, curve([[cx + 300, cy + 560], [cx + 240, cy + 300], [cx + 214, cy + 140 + lift]]), prog(f, 5, 25), 14, INK, 304);
  for (let i = 0; i < 3; i++) brush(ctx, curve([[cx + 214, cy - 40 + i * 50 + lift], [cx + 190, cy - 30 + i * 50 + lift], [cx + 172, cy - 10 + i * 50 + lift]], 6), prog(f, 18 + i * 3, 12), 10, INK, 305 + i);
  text(ctx, "Landed", cx, cy - 230 + lift, 54, "LBrush", DIM, prog(f, 25, 20), "center");
  const n = Math.round(500000 * prog(f, 40, 45));
  text(ctx, `Rp ${n.toLocaleString("id-ID")}`, cx, cy - 60 + lift, 64, "LDisplay", INK, prog(f, 35, 10), "center", 700);
  text(ctx, "sudah sampai", cx, cy + 10 + lift, 44, "LBrush", ACC, prog(f, 90, 20), "center");
  brush(ctx, [[cx - 60, cy + 140 + lift], [cx - 12, cy + 190 + lift], [cx + 74, cy + 92 + lift]], prog(f, 95, 18), 16, GECKO, 310);
  const r = rng(5);
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, d0 = 1 + r() * 0.1, k = prog(f, 105 + r() * 10, 24), d1 = d0 + 0.25 * k;
    if (k <= 0) continue;
    ctx.globalAlpha = Math.max(0, 1 - prog(f, 140, 25));
    brush(ctx, [[cx + Math.cos(a) * d0 * 300, cy + Math.sin(a) * d0 * 450], [cx + Math.cos(a) * d1 * 300, cy + Math.sin(a) * d1 * 450]], k, 7, i % 3 ? INK : ACC, 320 + i);
    ctx.globalAlpha = 1;
  }
  text(ctx, "Dewi knew the amount before Arif sent it.", cx, 1040, 36, "LDisplay", DIM, prog(f, 115, 30), "center", 500);
};
const E = (ctx: Ctx, f: number, env: Env) => { // end card
  paper(ctx);
  img(ctx, env, "logo", 960, 290, 200, prog(f, 0, 30));
  const s = Math.sin(f / 14) * 10;
  brush(ctx, curve([[760, 410], [900, 404 + s], [1060, 412 - s], [1160, 406]]), prog(f, 30, 30), 5, ACC, 402);
  text(ctx, "Money home, with no surprises.", 960, 500, 52, "LDisplay", INK, prog(f, 25, 30), "center", 700);
  text(ctx, "landed.adoranto737.workers.dev", 960, 568, 34, "LDisplay", ACC, prog(f, 45, 30), "center", 500);
  brush(ctx, [[560, 650], [1360, 650]], prog(f, 60, 30), 3, DIM, 401);
  text(ctx, "Market data", 700, 730, 30, "LDisplay", DIM, prog(f, 70, 20), "center", 500);
  img(ctx, env, "coingecko", 700, 800, 70, prog(f, 80, 30));
  text(ctx, "Built on", 1220, 730, 30, "LDisplay", DIM, prog(f, 75, 20), "center", 500);
  img(ctx, env, "solana", 1150, 800, 56, prog(f, 85, 30));
  text(ctx, "Solana", 1190, 818, 50, "LDisplay", INK, prog(f, 95, 25), "left", 700);
  text(ctx, "Long Tail: Consumer Apps with CoinGecko Data", 960, 960, 30, "LDisplay", DIM, prog(f, 100, 30), "center", 500);
};

export const story: Film = {
  meta: { title: "story", W: 1920, H: 1080, fps: FPS, bpm: 60, durationFrames: DURATION, kind: "story", holds: [[1040, 1110, "end card is read"]] },
  assets: { images: { logo: "assets/landed/logo.webp", coingecko: "assets/landed/coingecko.png", solana: "assets/landed/solana.png" } },
  shots: [
    { id: "singapore", start: 0, end: 240, draw: (c, l) => A(c, l) },
    { id: "leak", start: 240, end: 540, draw: (c, l) => B(c, l) },
    { id: "jakarta", start: 540, end: 750, draw: (c, l, e) => C(c, l, e) },
    { id: "landed", start: 750, end: 900, draw: (c, l) => D(c, l) },
    { id: "end", start: 900, end: 1110, draw: (c, l, e) => E(c, l, e) },
  ],
};
