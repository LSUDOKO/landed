import { expect, test, type Page } from "@playwright/test";
import { generateKeyPairSigner, getBase64EncodedWireTransaction, getBase64Encoder, getTransactionDecoder, lamports, signTransaction } from "@solana/kit";
import { fundLink, rpc, sendSol, sender, solOf, usdcOf } from "./helpers";

async function claimInUi(page: Page, secret: string, dest: string) {
  await page.goto(`/c#k=${secret}`);
  await expect(page.getByText(/Someone sent you 2\.50 USDC/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/^Live: .* last traded \d+/)).toBeVisible({ timeout: 30_000 });
  await page.locator(".note-panel").screenshot({ path: "test-results/claim-live.png" });
  await page.getByLabel("Your USDC deposit address (Solana)").fill(dest);
  await page.getByLabel("Your USDC deposit address (Solana)").blur();
  await expect(page.getByText(/This wallet has no USDC account yet/)).toBeVisible();
  await page.getByLabel(/I copied the address from the Solana network option/).check();
  await page.getByRole("button", { name: /^Claim 2\.50 USDC$/ }).click();
  await expect(page.getByText("Landed.")).toBeVisible({ timeout: 60_000 });
}

test("recipient claims a link into a fresh wallet; the link pays every fee and the sender gets the SOL back", async ({ page }) => {
  const from = await sender();
  const recipient = (await generateKeyPairSigner()).address;
  const { secret, link, signature } = await fundLink(from, 2_500_000n);
  const senderSolBefore = await solOf(from.address);

  await claimInUi(page, secret, recipient);

  await page.goto(`/r/${signature}?link=${link}&fiat=IDR`);
  await expect(page.getByRole("heading", { name: "Receipt" })).toBeVisible();
  await expect(page.getByText(/Rp\s?18\.400 per dollar/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("link", { name: "Claim transaction" })).toBeVisible({ timeout: 30_000 });

  expect(await usdcOf(recipient)).toBe(2_500_000n);
  expect(await solOf(recipient)).toBe(0n);
  expect(await solOf(link)).toBe(0n);
  expect(await solOf(from.address)).toBeGreaterThan(senderSolBefore);
});

test("dust sent to a link after funding cannot redirect the refund", async ({ page }) => {
  const from = await sender();
  const attacker = await generateKeyPairSigner();
  await (async () => {
    const sig = await rpc.requestAirdrop(attacker.address, lamports(1_000_000_000n)).send();
    for (let i = 0; i < 60; i++) {
      const st = await rpc.getSignatureStatuses([sig]).send();
      if (st.value[0]?.confirmationStatus) break;
      await new Promise((r) => setTimeout(r, 300));
    }
  })();
  const { secret, link } = await fundLink(from, 2_500_000n);
  for (let i = 0; i < 25; i++) await sendSol(attacker, link, BigInt(1000 + i));
  const attackerBefore = await solOf(attacker.address);

  await claimInUi(page, secret, (await generateKeyPairSigner()).address);

  expect(await solOf(attacker.address)).toBe(attackerBefore);
  expect(await solOf(link)).toBe(0n);
});

test("sender cancels an unclaimed link from My links and gets the USDC back", async ({ page }) => {
  const from = await sender();
  const before = await usdcOf(from.address);
  const { secret, link, signature } = await fundLink(from, 2_500_000n);
  expect(await usdcOf(from.address)).toBe(before - 2_500_000n);

  await page.addInitScript(
    (saved) => localStorage.setItem("landed:links:v1", JSON.stringify([saved])),
    {
      secret,
      link,
      sender: from.address,
      amount: "2.5",
      token: "USDC",
      fiat: "IDR",
      venue: "Indodax",
      rate: 18400,
      fundingSignature: signature,
      createdAt: Date.now(),
      network: "devnet",
    },
  );
  page.on("dialog", (d) => d.accept());
  await page.goto("/history");
  await expect(page.getByText("Not claimed yet")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Cancel and refund" }).click();
  await expect(page.getByText("Claimed or cancelled")).toBeVisible({ timeout: 60_000 });

  expect(await usdcOf(from.address)).toBe(before);
  expect(await solOf(link)).toBe(0n);
});

test("a request is paid through the Solana Action: metadata carries the live value, the transaction lands on-chain", async ({ page, request }) => {
  const from = await sender();
  const recipient = (await generateKeyPairSigner()).address;
  const q = `to=${recipient}&usdc=1.50&fiat=IDR&n=Mum`;

  const rules = await request.get("/actions.json");
  expect(rules.headers()["access-control-allow-origin"]).toBe("*");
  expect((await rules.json()).rules[0]).toEqual({ pathPattern: "/pay", apiPath: "/api/actions/pay" });

  const meta = await request.get(`/api/actions/pay?${q}`);
  expect(meta.headers()["x-blockchain-ids"]).toMatch(/^solana:/);
  const action = await meta.json();
  expect(action.title).toBe("Mum asked for 1.50 USDC");
  expect(action.description).toMatch(/about Rp\s?[\d.]+ at \w+ \(live CoinGecko data\)/);

  // The person asking keeps their request page open: it should notice the money arrive.
  await page.goto("/request");
  await page.getByLabel("Amount you need (IDR)").fill("27.000");
  await page.getByLabel("Your USDC deposit address (Solana)").fill(recipient);
  await expect(page.getByText(/Watching your address/)).toBeVisible({ timeout: 30_000 });

  // What a wallet does with a Blink: post its account, sign what comes back, send it.
  const built = await request.post(action.links.actions[0].href, { data: { account: from.address } });
  expect(built.ok()).toBe(true);
  const { transaction } = await built.json();
  const signed = await signTransaction([from.keyPair], getTransactionDecoder().decode(getBase64Encoder().encode(transaction)));
  const before = await usdcOf(from.address);
  const sig = await rpc.sendTransaction(getBase64EncodedWireTransaction(signed), { encoding: "base64", preflightCommitment: "confirmed" }).send();
  for (let i = 0; i < 100; i++) {
    const st = await rpc.getSignatureStatuses([sig]).send();
    if (st.value[0]?.err) throw new Error("payment failed on-chain");
    if (st.value[0]?.confirmationStatus === "confirmed" || st.value[0]?.confirmationStatus === "finalized") break;
    await new Promise((r) => setTimeout(r, 300));
  }
  expect(await usdcOf(recipient)).toBe(1_500_000n);
  expect(await usdcOf(from.address)).toBe(before - 1_500_000n);
  expect(await solOf(recipient)).toBe(0n);

  await expect(page.getByText(/1\.50 USDC arrived/)).toBeVisible({ timeout: 30_000 });

  // The quote went on-chain with it, so the receipt page can read it back.
  await page.goto(`/r/${sig}?fiat=IDR`);
  await expect(page.getByRole("heading", { name: "Receipt" })).toBeVisible({ timeout: 30_000 });

  // Refusals a wallet would show to the person.
  const self = await request.post(`/api/actions/pay?to=${from.address}&usdc=1&fiat=IDR`, { data: { account: from.address } });
  expect(self.status()).toBe(400);
  expect((await self.json()).message).toMatch(/your own wallet/);
});

test("the request page turns a rupiah amount into a pay link, and the pay page shows what they get", async ({ page }) => {
  const recipient = (await generateKeyPairSigner()).address;
  await page.goto("/request");
  await page.getByLabel("Amount you need (IDR)").fill("500.000");
  await page.getByLabel("Your USDC deposit address (Solana)").fill(recipient);
  await expect(page.getByText(/This wallet has no USDC account yet/)).toBeVisible({ timeout: 30_000 });
  const wa = page.getByRole("link", { name: "Share on WhatsApp" });
  await expect(wa).toBeVisible({ timeout: 30_000 });
  const payUrl = new URL(decodeURIComponent((await wa.getAttribute("href"))!).match(/http\S+\/pay\?\S+/)![0]);
  expect(payUrl.searchParams.get("to")).toBe(recipient);
  const usdc = Number(payUrl.searchParams.get("usdc"));
  expect(usdc).toBeGreaterThan(20);
  expect(usdc).toBeLessThan(40);

  await page.goto(payUrl.pathname + payUrl.search);
  await expect(page.getByRole("heading", { name: "Pay a request" })).toBeVisible();
  await expect(page.locator(".note-panel .figure")).toHaveText(/Rp\s?5\d\d\.\d{3}/, { timeout: 30_000 });
  await expect(page.getByText(recipient)).toBeVisible();
});

test("the claim page speaks Indonesian on an Indonesian phone, and can be switched", async ({ browser }) => {
  const from = await sender();
  const { secret } = await fundLink(from, 2_500_000n);
  // E2E_VIDEO_DIR records this flow for the demo film; it has its own context, so the config's video setting misses it.
  const film = process.env.E2E_VIDEO_DIR;
  const ctx = await browser.newContext({ locale: "id-ID", ...(film ? { viewport: { width: 1280, height: 720 }, recordVideo: { dir: film, size: { width: 1280, height: 720 } } } : {}) });
  const page = await ctx.newPage();
  await page.goto(`/c#k=${secret}`);
  await expect(page.getByText(/Seseorang mengirimi Anda 2[.,]50 USDC/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("Alamat deposit USDC Anda (Solana)")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Klaim 2\.50 USDC$/ })).toBeVisible();
  if (film) await page.waitForTimeout(6000);
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByText(/Someone sent you 2\.50 USDC/)).toBeVisible();
  await ctx.close();
});
