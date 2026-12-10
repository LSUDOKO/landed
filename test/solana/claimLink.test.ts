import { describe, expect, it } from "vitest";
import { LiteSVM, FailedTransactionMetadata } from "litesvm";
import {
  type Address,
  type Instruction,
  type KeyPairSigner,
  appendTransactionMessageInstructions,
  createTransactionMessage,
  generateKeyPairSigner,
  lamports,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from "@solana/kit";
import { AccountState, TOKEN_PROGRAM_ADDRESS, getMintEncoder, getTokenDecoder, getTokenEncoder } from "@solana-program/token";
import { SPL_MEMO_PROGRAM, BASE_FEE, linkSolLamports, type RentInfo, ata, buildFundLinkInstructions, buildSweepInstructions } from "@/lib/solana/claimLink";
import { buildPayInstructions } from "@/lib/solana/pay";
import { encodeMemo } from "@/lib/domain/memo";
import { newLinkSeed, signerFromSeed, seedToFragment, fragmentToSeed } from "@/lib/solana/secret";

const DECIMALS = 6;
const SOL = 1_000_000_000n;

async function setup() {
  const svm = new LiteSVM().withDefaultPrograms();
  svm.addProgramFromFile(SPL_MEMO_PROGRAM, "test/programs/spl_memo.so");
  const mintAuthority = await generateKeyPairSigner();
  const mint = (await generateKeyPairSigner()).address;
  svm.setAccount({
    address: mint,
    lamports: lamports(1_461_600n),
    programAddress: TOKEN_PROGRAM_ADDRESS,
    executable: false,
    data: new Uint8Array(
      getMintEncoder().encode({
        mintAuthority: mintAuthority.address,
        supply: 1_000_000_000_000n,
        decimals: DECIMALS,
        isInitialized: true,
        freezeAuthority: null,
      }),
    ),
    space: 82n,
  });
  const sender = await generateKeyPairSigner();
  svm.airdrop(sender.address, lamports(2n * SOL));
  await giveTokens(svm, sender.address, mint, 100_000_000n); // 100 USDC
  return { svm, mint, sender };
}

let RENT: RentInfo;
const rentOf = (svm: LiteSVM): RentInfo =>
  (RENT = { tokenAccount: svm.minimumBalanceForRentExemption(165n), systemAccount: svm.minimumBalanceForRentExemption(0n) });

async function giveTokens(svm: LiteSVM, owner: Address, mint: Address, amount: bigint) {
  svm.setAccount({
    address: await ata(owner, mint),
    lamports: lamports(svm.minimumBalanceForRentExemption(165n)),
    programAddress: TOKEN_PROGRAM_ADDRESS,
    executable: false,
    data: new Uint8Array(
      getTokenEncoder().encode({
        mint,
        owner,
        amount,
        delegate: null,
        state: AccountState.Initialized,
        isNative: null,
        delegatedAmount: 0n,
        closeAuthority: null,
      }),
    ),
    space: 165n,
  });
}

async function send(svm: LiteSVM, payer: KeyPairSigner, ixs: Instruction[]) {
  const msg = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(payer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash({ blockhash: svm.latestBlockhash(), lastValidBlockHeight: 1_000_000n }, m),
    (m) => appendTransactionMessageInstructions(ixs, m),
  );
  const tx = await signTransactionMessageWithSigners(msg);
  const res = svm.sendTransaction(tx);
  if (res instanceof FailedTransactionMetadata) throw new Error(`tx failed: ${res.err()} ${res.meta().logs().join("\n")}`);
  svm.expireBlockhash();
  return res;
}

function tokenBalance(svm: LiteSVM, account: Address): bigint | null {
  const acc = svm.getAccount(account);
  if (!acc.exists) return null;
  return getTokenDecoder().decode(acc.data).amount;
}

const lamportsOf = (svm: LiteSVM, a: Address) => BigInt(svm.getBalance(a) ?? 0n);

const memo = encodeMemo({ fiat: "IDR", rate: 18412, venue: "indodax", token: "USDC", amount: 25_000_000n, ts: 1765280000 });

describe("claim link on LiteSVM", () => {
  it("fund puts the exact stablecoin amount and fee SOL into the link", async () => {
    const { svm, mint, sender } = await setup();
    rentOf(svm);
    const link = await signerFromSeed(newLinkSeed());
    await send(svm, sender, await buildFundLinkInstructions({ sender, link: link.address, mint, decimals: DECIMALS, amount: 25_000_000n, memo, rent: RENT }));
    expect(tokenBalance(svm, await ata(link.address, mint))).toBe(25_000_000n);
    expect(tokenBalance(svm, await ata(sender.address, mint))).toBe(75_000_000n);
    expect(lamportsOf(svm, link.address)).toBe(linkSolLamports(RENT));
  });

  it("sweep to a wallet without a USDC account: recipient gets only USDC, link ends empty, sender gets the rest back", async () => {
    const { svm, mint, sender } = await setup();
    rentOf(svm);
    const link = await signerFromSeed(newLinkSeed());
    await send(svm, sender, await buildFundLinkInstructions({ sender, link: link.address, mint, decimals: DECIMALS, amount: 25_000_000n, memo, rent: RENT }));
    const senderLamportsBefore = lamportsOf(svm, sender.address);
    const recipient = (await generateKeyPairSigner()).address;

    await send(
      svm,
      link,
      await buildSweepInstructions({
        link,
        destination: { kind: "owner", owner: recipient, tokenAccountExists: false },
        refundTo: sender.address,
        mint,
        decimals: DECIMALS,
        amount: 25_000_000n,
        linkLamports: lamportsOf(svm, link.address),
        rent: RENT,
      }),
    );

    expect(tokenBalance(svm, await ata(recipient, mint))).toBe(25_000_000n);
    expect(lamportsOf(svm, recipient)).toBe(0n); // no SOL dust sent to the recipient
    expect(svm.getAccount(await ata(link.address, mint)).exists).toBe(false);
    expect(lamportsOf(svm, link.address)).toBe(0n);
    // Sender gets back: link's token-account rent + leftover SOL (LINK_SOL - fee - recipient account rent).
    expect(lamportsOf(svm, sender.address) - senderLamportsBefore).toBe(RENT.tokenAccount + linkSolLamports(RENT) - BASE_FEE - RENT.tokenAccount);
  });

  it("sweep into an existing token account (exchange deposit address) pays no rent", async () => {
    const { svm, mint, sender } = await setup();
    rentOf(svm);
    const link = await signerFromSeed(newLinkSeed());
    await send(svm, sender, await buildFundLinkInstructions({ sender, link: link.address, mint, decimals: DECIMALS, amount: 10_000_000n, memo, rent: RENT }));
    const exchange = (await generateKeyPairSigner()).address;
    await giveTokens(svm, exchange, mint, 5n);
    const senderBefore = lamportsOf(svm, sender.address);

    await send(
      svm,
      link,
      await buildSweepInstructions({
        link,
        destination: { kind: "tokenAccount", tokenAccount: await ata(exchange, mint) },
        refundTo: sender.address,
        mint,
        decimals: DECIMALS,
        amount: 10_000_000n,
        linkLamports: lamportsOf(svm, link.address),
        rent: RENT,
      }),
    );
    expect(tokenBalance(svm, await ata(exchange, mint))).toBe(10_000_005n);
    expect(lamportsOf(svm, link.address)).toBe(0n);
    expect(lamportsOf(svm, sender.address) - senderBefore).toBe(RENT.tokenAccount + linkSolLamports(RENT) - BASE_FEE);
  });

  it("cancel returns everything to the sender", async () => {
    const { svm, mint, sender } = await setup();
    rentOf(svm);
    const link = await signerFromSeed(newLinkSeed());
    const solBefore = lamportsOf(svm, sender.address);
    await send(svm, sender, await buildFundLinkInstructions({ sender, link: link.address, mint, decimals: DECIMALS, amount: 40_000_000n, memo, rent: RENT }));
    await send(
      svm,
      link,
      await buildSweepInstructions({
        link,
        destination: { kind: "owner", owner: sender.address, tokenAccountExists: true },
        refundTo: sender.address,
        mint,
        decimals: DECIMALS,
        amount: 40_000_000n,
        linkLamports: lamportsOf(svm, link.address),
        rent: RENT,
      }),
    );
    expect(tokenBalance(svm, await ata(sender.address, mint))).toBe(100_000_000n);
    // Only the two transaction fees are lost.
    expect(solBefore - lamportsOf(svm, sender.address)).toBe(2n * BASE_FEE);
  });

  it("a link cannot be swept twice", async () => {
    const { svm, mint, sender } = await setup();
    rentOf(svm);
    const link = await signerFromSeed(newLinkSeed());
    await send(svm, sender, await buildFundLinkInstructions({ sender, link: link.address, mint, decimals: DECIMALS, amount: 1_000_000n, memo, rent: RENT }));
    const args = {
      link,
      destination: { kind: "owner" as const, owner: sender.address, tokenAccountExists: true },
      refundTo: sender.address,
      mint,
      decimals: DECIMALS,
      amount: 1_000_000n,
      rent: RENT,
    };
    await send(svm, link, await buildSweepInstructions({ ...args, linkLamports: lamportsOf(svm, link.address) }));
    await expect(buildSweepInstructions({ ...args, linkLamports: lamportsOf(svm, link.address) })).rejects.toThrow(/enough SOL/);
  });

  it("secret round-trips through the URL fragment", async () => {
    const seed = newLinkSeed();
    const a = await signerFromSeed(seed);
    const b = await signerFromSeed(fragmentToSeed(seedToFragment(seed)));
    expect(a.address).toBe(b.address);
    expect(() => fragmentToSeed("abc")).toThrow();
  });
});

describe("paying a request directly on LiteSVM", () => {
  it("to a wallet that never held USDC: the account is created, the payer covers its rent, the recipient needs no SOL", async () => {
    const { svm, mint, sender } = await setup();
    const rent = rentOf(svm);
    const recipient = (await generateKeyPairSigner()).address;
    const solBefore = lamportsOf(svm, sender.address);
    await send(svm, sender, await buildPayInstructions({ payer: sender, destination: { kind: "owner", owner: recipient, tokenAccountExists: false }, mint, decimals: DECIMALS, amount: 27_650_000n, memo }));
    expect(tokenBalance(svm, await ata(recipient, mint))).toBe(27_650_000n);
    expect(tokenBalance(svm, await ata(sender.address, mint))).toBe(100_000_000n - 27_650_000n);
    expect(lamportsOf(svm, recipient)).toBe(0n);
    expect(solBefore - lamportsOf(svm, sender.address)).toBe(rent.tokenAccount + BASE_FEE);
  });

  it("into an exchange's existing deposit account: only the network fee is spent", async () => {
    const { svm, mint, sender } = await setup();
    const exchange = (await generateKeyPairSigner()).address;
    await giveTokens(svm, exchange, mint, 5_000_000n);
    const deposit = await ata(exchange, mint);
    const solBefore = lamportsOf(svm, sender.address);
    await send(svm, sender, await buildPayInstructions({ payer: sender, destination: { kind: "tokenAccount", tokenAccount: deposit }, mint, decimals: DECIMALS, amount: 10_000_000n }));
    expect(tokenBalance(svm, deposit)).toBe(15_000_000n);
    expect(solBefore - lamportsOf(svm, sender.address)).toBe(BASE_FEE);
  });

  it("refuses to pay yourself, and refuses a zero amount", async () => {
    const { mint, sender } = await setup();
    await expect(buildPayInstructions({ payer: sender, destination: { kind: "owner", owner: sender.address, tokenAccountExists: true }, mint, decimals: DECIMALS, amount: 1n })).rejects.toThrow(/your own wallet/);
    await expect(buildPayInstructions({ payer: sender, destination: { kind: "tokenAccount", tokenAccount: await ata(sender.address, mint) }, mint, decimals: DECIMALS, amount: 1n })).rejects.toThrow(/your own USDC account/);
    await expect(buildPayInstructions({ payer: sender, destination: { kind: "owner", owner: (await generateKeyPairSigner()).address, tokenAccountExists: true }, mint, decimals: DECIMALS, amount: 0n })).rejects.toThrow(/greater than zero/);
  });
});
