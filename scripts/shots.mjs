// Screenshots of the running site for review: node scripts/shots.mjs <baseUrl> <outDir>
import { chromium, devices } from "@playwright/test";
import { mkdirSync } from "node:fs";
const base = process.argv[2] ?? "http://localhost:3456", out = process.argv[3] ?? "test-results/shots";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const errors = [];
async function shoot(name, path, { device, full = true, wait = 3200, y } = {}) {
  const ctx = await browser.newContext(device ? { ...devices[device] } : { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${name}: ${m.text().slice(0, 200)}`); });
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(wait);
  if (full) { // walk the page so everything that reveals on scroll has revealed
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let s = 0; s < h; s += 500) { await page.evaluate((v) => window.scrollTo(0, v), s); await page.waitForTimeout(260); }
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(700);
  }
  if (y !== undefined) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(900); }
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: full && y === undefined });
  await ctx.close();
}
const only = process.argv[4];
const jobs = [
  ["hero", "/", { full: false }],
  ["home", "/", {}],
  ["send", "/send?amount=25&fiat=IDR", {}],
  ["history", "/history", {}],
  ["home-phone", "/", { device: "iPhone 13" }],
  ["hero-phone", "/", { device: "iPhone 13", full: false }],
  ["send-phone", "/send?amount=25&fiat=IDR", { device: "iPhone 13" }],
];
for (const [n, p, o] of jobs) if (!only || only.split(",").includes(n)) await shoot(n, p, o);
await browser.close();
console.log(errors.length ? "ERRORS\n" + [...new Set(errors)].join("\n") : "no page errors");
