// Renders Landed's icons and link-preview cards to PNG. Run: node scripts/brand-assets.mjs
// Uses the Playwright Chromium already installed for the e2e tests (or CHROME_PATH).
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";

const PAPER = "#eef1ea", INK = "#17263a", NOTE = "#1e6b57", NOTE_DEEP = "#134a3c";

// The mark: a bold L and the wordmark's dot, on banknote green. Geometry only, so it renders without fonts.
const mark = (pad = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${64 + 2 * pad} ${64 + 2 * pad}">
  <rect x="${-pad}" y="${-pad}" width="${64 + 2 * pad}" height="${64 + 2 * pad}" rx="${pad ? 0 : 14}" fill="${NOTE}"/>
  <rect x="17" y="13" width="10" height="36" rx="1.5" fill="${PAPER}"/>
  <rect x="17" y="39" width="22" height="10" rx="1.5" fill="${PAPER}"/>
  <circle cx="46.5" cy="44" r="5.5" fill="${PAPER}"/>
</svg>`;

writeFileSync("app/icon.svg", mark());

function guilloche() {
  let out = "";
  for (let k = 0; k < 18; k++) {
    let d = "";
    for (let x = 0; x <= 1200; x += 8) {
      const y = 315 + Math.sin(x / 70 + k * 0.45) * (90 + k * 9) + Math.cos(x / 31 + k) * 14;
      d += `${x === 0 ? "M" : "L"}${x},${y.toFixed(1)} `;
    }
    out += `<path d="${d}" fill="none" stroke="#fff" stroke-width="1.2"/>`;
  }
  return `<svg viewBox="0 0 1200 630" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;opacity:.13">${out}</svg>`;
}

const card = (eyebrow, title, sub) => `<!doctype html><html><head>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=IBM+Plex+Sans:wght@500&display=block" rel="stylesheet">
<style>
  *{margin:0;box-sizing:border-box} body{width:1200px;height:630px;background:${PAPER};font-family:'IBM Plex Sans';color:${INK};padding:56px;display:flex;flex-direction:column;gap:36px}
  .word{font:800 44px 'Bricolage Grotesque';letter-spacing:-.03em}
  .word:after{content:"";display:inline-block;width:.42em;height:.42em;margin-left:.12em;border-radius:50%;background:${NOTE}}
  .note{position:relative;flex:1;border-radius:28px;background:linear-gradient(135deg,${NOTE},${NOTE_DEEP});color:${PAPER};padding:52px 56px;overflow:hidden;display:flex;flex-direction:column;justify-content:center;gap:18px}
  .eyebrow{font-size:30px;opacity:.85} h1{font:800 84px/1 'Bricolage Grotesque';letter-spacing:-.035em} p{font-size:30px;opacity:.9;max-width:900px}
</style></head><body><div class="word">Landed</div><div class="note">${guilloche()}<div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${sub}</p></div></body></html>`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
async function render(html, path, w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path, ...(path.endsWith(".jpg") ? { type: "jpeg", quality: 86 } : { type: "png" }) });
  await page.close();
}
const svgPage = (svg, size) => `<html><body style="margin:0">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`;

await render(svgPage(mark(), 180).replace('rx="14"', 'rx="0"'), "app/apple-icon.png", 180, 180);
await render(svgPage(mark(), 192), "public/icon-192.png", 192, 192);
await render(svgPage(mark(), 512), "public/icon-512.png", 512, 512);
await render(svgPage(mark(10), 512), "public/icon-maskable-512.png", 512, 512);
await render(card("Send dollars home on Solana", "See what arrives before you send.", "Live exchange rates from CoinGecko, compared across every exchange that takes USDC. The money travels as a link."), "app/opengraph-image.jpg", 1200, 630);
await render(card("A money link, sent on Solana", "You’ve been sent money.", "Open the link to see what it’s worth in your currency today, and claim it to your exchange account. No wallet needed."), "app/c/opengraph-image.jpg", 1200, 630);
await browser.close();
console.log("brand assets written");
