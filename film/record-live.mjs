// Records the live site for the demo film, one clip per scene: node film/record-live.mjs [baseUrl]
import { chromium } from "@playwright/test";
import { mkdirSync, renameSync } from "node:fs";

const base = process.argv[2] ?? "https://landed.adoranto737.workers.dev";
const out = new URL("./raw/live/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const size = { width: 1440, height: 810 };
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable" });

async function glide(page, to, ms = 1800) {
  await page.evaluate(async ([target, dur]) => {
    const el = typeof target === "string" ? document.querySelector(target) : null;
    const y0 = scrollY, y1 = el ? el.getBoundingClientRect().top + scrollY - 90 : y0 + target;
    const t0 = performance.now();
    await new Promise((r) => { const f = (t) => { const k = Math.min(1, (t - t0) / dur); scrollTo(0, y0 + (y1 - y0) * (0.5 - Math.cos(Math.PI * k) / 2)); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
  }, [to, ms]);
}
const typeSlow = (loc, text) => loc.pressSequentially(text, { delay: 140 });

async function clip(name, fn) {
  const ctx = await browser.newContext({ viewport: size, recordVideo: { dir: out, size } });
  const page = await ctx.newPage();
  try { await fn(page); } catch (e) { console.error(name, e.message); }
  const v = page.video();
  await ctx.close();
  renameSync(await v.path(), `${out}${name}.webm`);
  console.log("recorded", name);
}

await clip("a-home", async (p) => {
  await p.goto(base + "/", { waitUntil: "networkidle", timeout: 90_000 });
  await p.waitForTimeout(3500);
  await glide(p, "#rates", 2200); await p.waitForTimeout(1200);
  const amt = p.locator("#amt"); await amt.fill(""); await typeSlow(amt, "25");
  await p.waitForTimeout(3500);
  await glide(p, 520, 2600); await p.waitForTimeout(3000);
  await glide(p, 520, 2600); await p.waitForTimeout(3000);
  await glide(p, 520, 2600); await p.waitForTimeout(2500);
});

await clip("b-send", async (p) => {
  await p.goto(base + "/send?amount=25", { waitUntil: "networkidle", timeout: 90_000 });
  await p.waitForTimeout(3500);
  await glide(p, 350, 2000); await p.waitForTimeout(2000);
  await glide(p, -350, 1200);
  await p.getByText("They get exactly").click(); await p.waitForTimeout(800);
  await typeSlow(p.locator("#target"), "500000"); await p.waitForTimeout(4000);
  await glide(p, 400, 2200); await p.waitForTimeout(3000);
});

await clip("c-token-alert", async (p) => {
  await p.goto(base + "/send?amount=25", { waitUntil: "networkidle", timeout: 90_000 });
  await p.waitForTimeout(1500);
  await glide(p, "#paywith", 1500);
  await p.locator("#paywith").selectOption({ index: 1 });
  await p.locator(".swap-preview").waitFor({ timeout: 30_000 }); await p.waitForTimeout(1000);
  await glide(p, ".swap-preview", 1500); await p.waitForTimeout(4500);
  const panel = p.locator(".panel", { hasText: "Get told when it is" });
  await panel.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
  await panel.locator("button", { hasText: "Set rate alert" }).click(); await p.waitForTimeout(3500);
});

await clip("d-request", async (p) => {
  await p.goto(base + "/request", { waitUntil: "networkidle", timeout: 90_000 });
  await p.waitForTimeout(2500);
  await typeSlow(p.locator("#rq-value"), "500.000");
  await p.locator("#rq-dest-in").fill("9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM");
  await p.locator(".qr").waitFor({ timeout: 30_000 }); await p.waitForTimeout(1500);
  await glide(p, ".qr", 2000); await p.waitForTimeout(4000);
});

await clip("e-provenance", async (p) => {
  await p.goto(base + "/", { waitUntil: "networkidle", timeout: 90_000 });
  await glide(p, "#rates", 1500); await p.waitForTimeout(800);
  const src = p.getByText("Where these numbers come from").first();
  await src.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
  await src.click(); await p.waitForTimeout(1200);
  await glide(p, 300, 1800); await p.waitForTimeout(4500);
});

await browser.close();
