// Front-end smoke check against a running site: node scripts/check-ui.mjs [baseUrl]
// Drives the real pages in Chrome and fails loudly on anything a visitor would notice.
import { chromium, devices } from "@playwright/test";
const base = process.argv[2] ?? "http://localhost:3456";
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const results = [];
const ok = (name, pass, detail = "") => { results.push({ name, pass, detail }); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const T = 45_000;

async function open(path, opts = {}) {
  const ctx = await browser.newContext(opts.device ? { ...devices[opts.device], ...opts.ctx } : { viewport: { width: opts.w ?? 1440, height: 900 }, ...opts.ctx });
  const page = await ctx.newPage(); page.setDefaultTimeout(T);
  const problems = [];
  page.on("pageerror", (e) => problems.push("js: " + e.message.slice(0, 160)));
  page.on("console", (m) => { if (m.type() === "error") problems.push("console: " + m.text().slice(0, 160)); });
  page.on("response", (r) => { if (r.status() >= 400 && !r.url().includes("/api/history?") && !r.url().endsWith("/no-such-page")) problems.push(`http ${r.status()}: ${r.url().replace(base, "").slice(0, 90)}`); });
  page.on("requestfailed", (r) => { if (!r.url().includes("_rsc=") && r.failure()?.errorText !== "net::ERR_ABORTED") problems.push(`failed: ${r.url().replace(base, "").slice(0, 90)} ${r.failure()?.errorText}`); });
  const res = await page.goto(base + path, { waitUntil: "networkidle", timeout: 90_000 });
  return { ctx, page, problems, status: res?.status() };
}
const walk = async (page) => { const h = await page.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < h; y += 450) { await page.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y); await page.waitForTimeout(220); } await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(1100); };
const audit = (page) => page.evaluate(() => ({
  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  brokenImgs: [...document.images].filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.getAttribute("src")),
  hidden: [...document.querySelectorAll("main h1, main h2, main h3, main p, main .btn")].filter((e) => { let n = e, o = 1; while (n && n !== document.body) { o *= Number(getComputedStyle(n).opacity); n = n.parentElement; } return o < 0.95 && e.getBoundingClientRect().height > 0; }).map((e) => e.textContent.trim().slice(0, 40)),
  brush: document.querySelector("h1") ? getComputedStyle(document.querySelector("h1")).fontFamily : "",
}));

// 1. every page, three widths: loads clean, nothing overflows, every picture arrives, nothing left invisible
for (const [label, opts] of [["desktop 1440", { w: 1440 }], ["tablet 820", { w: 820 }], ["iPhone 13", { device: "iPhone 13" }], ["small phone 320", { w: 320 }]]) {
  for (const path of ["/", "/send?amount=25&fiat=IDR", "/request", "/pay?to=9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM&usdc=27.65&fiat=IDR&n=Mum", "/pay", "/history", "/c", "/r/not-a-real-signature"]) {
    const { ctx, page, problems, status } = await open(path, opts);
    await page.waitForTimeout(path === "/" ? 3400 : 1200); await walk(page);
    let a = await audit(page);
    // A cold dev server can hydrate after the first pass; one more pass tells a slow start from a real miss.
    if (a.hidden.length) { await walk(page); a = await audit(page); }
    const bad = [status !== 200 && `status ${status}`, a.overflow > 1 && `sideways scroll ${a.overflow}px`, a.brokenImgs.length && `broken images ${a.brokenImgs.join(",")}`, a.hidden.length && `still invisible: ${a.hidden.slice(0, 3).join(" | ")}`, ...problems].filter(Boolean);
    ok(`${label} ${path}`, bad.length === 0, [...new Set(bad)].join("; "));
    await ctx.close();
  }
}

// 2. desktop nav and hero buttons go where they say
{
  const { ctx, page } = await open("/");
  await page.waitForTimeout(3200);
  ok("brush font is applied to the headline", /Covered By Your Grace/i.test((await audit(page)).brush));
  const logoDrawn = await page.evaluate(() => [...document.querySelectorAll(".hero-logo mask path")].every((p) => getComputedStyle(p).opacity === "1"));
  ok("hero wordmark finishes drawing", logoDrawn);
  const inView = (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.top < innerHeight * 0.6 && r.bottom > 0; }, sel);
  await page.locator(".hero a.btn.secondary").click(); await page.waitForTimeout(1500);
  ok("'See live rates' scrolls to the quote", (await inView("#rates")) && page.url().endsWith("#rates"));
  ok("nav bar turns to glass after scrolling", await page.evaluate(() => document.querySelector(".nav").classList.contains("scrolled")));
  await page.locator(".nav-links a", { hasText: "How it works" }).click(); await page.waitForTimeout(1500);
  ok("nav 'How it works' scrolls to the steps", await inView("#how"));
  const lines = await page.evaluate(() => [...document.querySelectorAll(".how-line span")].map((s) => new DOMMatrix(getComputedStyle(s).transform).d));
  await page.mouse.wheel(0, 700); await page.waitForTimeout(1200);
  const lines2 = await page.evaluate(() => [...document.querySelectorAll(".how-line span")].map((s) => new DOMMatrix(getComputedStyle(s).transform).d));
  ok("step lines grow as you scroll", lines2[0] > lines[0], `${lines[0].toFixed(2)} -> ${lines2[0].toFixed(2)}`);
  await page.locator(".nav-links a", { hasText: /^Send$/ }).click(); await page.waitForURL("**/send");
  ok("nav 'Send' opens /send and is marked current", (await page.locator(".nav-links a[aria-current=page]").innerText()) === "Send");
  await page.locator(".nav-links a", { hasText: "My links" }).click(); await page.waitForURL("**/history");
  ok("nav 'My links' opens /history", (await page.locator("h1").innerText()).includes("My links"));
  await page.locator(".nav-links a", { hasText: "Live rates" }).click(); await page.waitForURL("**/#rates"); await page.waitForTimeout(1800);
  ok("'Live rates' from another page lands on the quote", await inView("#rates"));
  await page.locator(".nav-logo").click(); await page.waitForTimeout(800);
  await page.goto(base + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(2600);
  await page.locator(".hero a.btn", { hasText: "Send money" }).click(); await page.waitForURL("**/send");
  ok("hero 'Send money' opens /send", true);
  await ctx.close();
}

// 3. the live quote reacts to what you type
{
  const { ctx, page } = await open("/");
  await page.locator("#rates").scrollIntoViewIfNeeded();
  const fig = page.locator(".quote-card .note-panel .figure");
  await fig.waitFor(); const before = await fig.innerText();
  await page.locator("#amt").fill("100"); await page.waitForFunction((b) => document.querySelector(".quote-card .note-panel .figure")?.textContent !== b, before);
  const after = await fig.innerText();
  ok("quote changes when the amount changes", after !== before, `${before} -> ${after}`);
  ok("send button carries the amount", (await page.locator(".quote-card a.btn").getAttribute("href")).includes("amount=100"));
  const sel = page.locator(".quote-card select").first(); await sel.selectOption("INR");
  await page.waitForFunction(() => /₹|INR|No market/.test(document.querySelector(".quote-card .note-panel")?.textContent ?? ""));
  ok("quote changes when the country changes", true, (await fig.innerText()));
  ok("CoinGecko attribution is shown on the quote", /CoinGecko/.test(await page.locator(".quote-card .note-panel").innerText()));
  await ctx.close();
}

// 4. send page: pay-with preview and a rate alert round trip
{
  const { ctx, page } = await open("/send?amount=25&fiat=IDR");
  ok("send page keeps the amount from the link", (await page.locator("input.amount-input").inputValue()) === "25");
  await page.locator("#paywith").selectOption({ index: 1 });
  await page.locator(".swap-preview").waitFor();
  ok("choosing another token shows the swap preview", /CoinGecko/.test(await page.locator(".swap-preview").innerText()));
  const alertPanel = page.locator(".panel", { hasText: "Get told when it is" });
  await alertPanel.locator("button", { hasText: "Set rate alert" }).click();
  await alertPanel.locator(".alerts li").first().waitFor();
  ok("a rate alert can be set", true, (await alertPanel.locator(".alerts li").first().innerText()).replace(/\s+/g, " ").slice(0, 60));
  await alertPanel.locator(".alerts button", { hasText: "Remove" }).first().click(); await page.waitForTimeout(400);
  ok("and removed", (await alertPanel.locator(".alerts li").count()) === 0);
  await ctx.close();
}

// 4b. "they get exactly", and a request that becomes a pay link and a Blink
{
  const { ctx, page } = await open("/send?amount=25&fiat=IDR");
  await page.getByText("They get exactly").click(); await page.locator("#target").fill("500000");
  await page.waitForFunction(() => /You send \d+\.\d\d USDC/.test(document.querySelector(".step")?.textContent ?? ""));
  const fig = page.locator(".flow-side .note-panel .figure");
  await page.waitForFunction(() => { const n = Number((document.querySelector(".flow-side .note-panel .figure")?.textContent ?? "").replace(/\D/g, "")); return n >= 500000 && n < 520000; });
  ok("'They get exactly' 500.000 rupiah works out the dollars", true, `${(await page.locator(".step").first().locator("p.small").innerText()).slice(0, 24)} -> ${await fig.innerText()}`);
  await page.goto(base + "/request", { waitUntil: "networkidle" });
  await page.locator("#rq-value").fill("500.000"); await page.locator("#rq-dest-in").fill("9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM");
  await page.locator(".qr").waitFor();
  const wa = decodeURIComponent(await page.locator('a[href^="https://wa.me"]').getAttribute("href"));
  ok("request page produces a pay link", /\/pay\?to=9WzDX\S+&usdc=\d+\.\d\d&fiat=IDR/.test(wa));
  await page.locator("#rq-dest-in").fill("not-an-address");
  ok("request page rejects a bad address and hides the link", (await page.locator(".notice.danger").count()) === 1 && (await page.locator(".qr").count()) === 0);
  const res = await page.request.get(base + "/api/actions/pay?to=9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM&usdc=27.65&fiat=IDR&n=Mum");
  const action = await res.json();
  ok("Blink endpoint describes the request with a live CoinGecko value", res.headers()["access-control-allow-origin"] === "*" && /CoinGecko/.test(action.description) && action.links.actions.length === 1, action.title);
  await ctx.close();
}

// 4c. a wrong address gets a real 404 page, not a blank one
{
  const { ctx, page, status } = await open("/no-such-page");
  ok("unknown pages return 404 with a way back", status === 404 && (await page.locator("h1").innerText()).includes("Nothing landed here") && (await page.locator("main a.btn").count()) === 2);
  await ctx.close();
}

// 5. phone menu
{
  const { ctx, page } = await open("/", { device: "iPhone 13" });
  await page.waitForTimeout(1500);
  ok("phone: desktop links are hidden, menu button shows", !(await page.locator(".nav-links").isVisible()) && (await page.locator(".nav-toggle").isVisible()));
  await page.locator(".nav-toggle").tap(); await page.locator("#nav-sheet").waitFor();
  ok("phone: menu opens", (await page.locator(".nav-toggle").getAttribute("aria-expanded")) === "true");
  await page.locator("#nav-sheet a", { hasText: "My links" }).tap(); await page.waitForURL("**/history"); await page.waitForTimeout(500);
  ok("phone: menu link navigates and the menu closes", (await page.locator("#nav-sheet").count()) === 0);
  await ctx.close();
}

// 6. reduced motion and keyboard
{
  const { ctx, page, problems } = await open("/", { ctx: { reducedMotion: "reduce" } });
  await page.waitForTimeout(700);
  ok("reduced motion: page loads without errors", problems.length === 0, problems.join("; "));
  const still = await page.evaluate(() => ({ plate: getComputedStyle(document.querySelector(".hero-plate > div")).animationName, logo: [...document.querySelectorAll(".hero-logo mask path")].every((p) => getComputedStyle(p).opacity === "1"), h1: Number(getComputedStyle(document.querySelector(".hero h1").parentElement).opacity) }));
  ok("reduced motion: hero is complete at once and the plate holds still", still.plate === "none" && still.logo && still.h1 > 0.95, JSON.stringify(still));
  await page.keyboard.press("Tab");
  ok("keyboard: first Tab reaches 'Skip to content'", (await page.evaluate(() => document.activeElement?.textContent?.trim())) === "Skip to content");
  await ctx.close();
}

// 7. no JavaScript: is the page still readable?
{
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage();
  await page.goto(base + "/", { waitUntil: "load", timeout: 90_000 });
  const vis = await page.evaluate(() => { const o = (e) => { let n = e, v = 1; while (n && n !== document.body) { v *= Number(getComputedStyle(n).opacity); n = n.parentElement; } return v; }; return { h1: o(document.querySelector(".hero h1")), h2: o(document.querySelector("#rates h2")), logo: [...document.querySelectorAll(".hero-logo mask path")].every((p) => getComputedStyle(p).opacity === "1" && getComputedStyle(p).strokeDasharray === "none"), art: getComputedStyle(document.querySelector(".card-art img")).clipPath }; });
  ok("without JavaScript the headline, sections, wordmark and card art are still visible", vis.h1 > 0.95 && vis.h2 > 0.95 && vis.logo && vis.art === "none", JSON.stringify(vis));
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
