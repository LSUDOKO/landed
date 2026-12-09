import { expect, test, type Page } from "@playwright/test";
import { generateKeyPairSigner, lamports } from "@solana/kit";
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
