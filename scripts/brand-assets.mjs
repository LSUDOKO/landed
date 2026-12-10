// Icons and link-preview cards, built from the brush art in public/art (see art/README.md).
// Run: CHROME_PATH=/usr/bin/google-chrome-stable node scripts/brand-assets.mjs
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";

const uri = (f, type = "image/webp") => `data:${type};base64,${readFileSync(f).toString("base64")}`;
const plate = uri("public/art/plate-960.webp"), logo = uri("public/art/logo.webp"), ra = uri("public/art/ribbon-a.webp"), rb = uri("public/art/ribbon-b.webp"), mark = uri("public/art/mark.png", "image/png");

const icon = (size, pad = 0) => `<html><body style="margin:0;width:${size}px;height:${size}px;background:#000;display:grid;place-items:center"><img src="${mark}" style="width:${100 - pad * 2}%"></body></html>`;
const card = (title, sub) => `<html><head><link href="https://fonts.googleapis.com/css2?family=Covered+By+Your+Grace&family=IBM+Plex+Sans:wght@400;500&display=block" rel="stylesheet"><style>
  body{margin:0;width:1200px;height:630px;background:#000;color:#f5f5f2;position:relative;overflow:hidden;font-family:'IBM Plex Sans'}
  .plate{position:absolute;inset:-4%;background:url(${plate}) center 35%/cover;opacity:.8}
  .shade{position:absolute;inset:0;background:radial-gradient(60% 55% at 50% 50%,rgb(0 0 0/.5),transparent),linear-gradient(180deg,rgb(0 0 0/.2),transparent 40%,rgb(0 0 0/.75))}
  .ra{position:absolute;top:-40px;left:-30px;width:290px}.rb{position:absolute;right:-30px;bottom:-40px;width:330px}
  main{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;text-align:center;gap:18px}
  .logo{width:330px}h1{font:400 92px/0.95 'Covered By Your Grace';margin:0;max-width:900px}p{font-size:30px;margin:0;max-width:760px;color:#d8d8d3;line-height:1.35}
</style></head><body><div class="plate"></div><div class="shade"></div><img class="ra" src="${ra}"><img class="rb" src="${rb}"><main><img class="logo" src="${logo}"><h1>${title}</h1><p>${sub}</p></main></body></html>`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
async function render(html, path, w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(html, { waitUntil: "load", timeout: 90_000 });
  await page.evaluate(() => Promise.all([document.fonts.load("92px 'Covered By Your Grace'"), document.fonts.load("30px 'IBM Plex Sans'")]).then(() => document.fonts.ready));
  if (html.includes("<h1>") && !(await page.evaluate(() => document.fonts.check("92px 'Covered By Your Grace'")))) throw new Error("brush font did not load; re-run");
  await page.screenshot({ path, ...(path.endsWith(".jpg") ? { type: "jpeg", quality: 84 } : { type: "png" }) });
  await page.close();
}
await render(icon(96), "app/icon.png", 96, 96);
await render(icon(180, 6), "app/apple-icon.png", 180, 180);
await render(icon(192), "public/icon-192.png", 192, 192);
await render(icon(512), "public/icon-512.png", 512, 512);
await render(icon(512, 12), "public/icon-maskable-512.png", 512, 512);
await render(card("See what lands before you send.", "Send dollars home as a link. Live rates from CoinGecko, compared across every exchange."), "app/opengraph-image.jpg", 1200, 630);
await render(card("You’ve been sent money.", "Open the link to see what it’s worth today and claim it. No wallet needed."), "app/c/opengraph-image.jpg", 1200, 630);
await browser.close();
console.log("brand assets written");
