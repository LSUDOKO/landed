import {
  type Address,
  type Instruction,
  type KeyPairSigner,
  type Signature,
  address,
  appendTransactionMessageInstructions,
  createSolanaRpc,
  createTransactionMessage,
  getBase64EncodedWireTransaction,
  getSignatureFromTransaction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from "@solana/kit";
import { TOKEN_PROGRAM_ADDRESS, getTokenDecoder } from "@solana-program/token";
import { ata, type Destination, type RentInfo } from "./claimLink";
import { getRpcUrl, getServerRpcUrl } from "./config";
import { parseMemo, type MemoQuote } from "@/lib/domain/memo";

export type Rpc = ReturnType<typeof createSolanaRpc>;

let rpcSingleton: Rpc | null = null;
export function getRpc(): Rpc {
  return (rpcSingleton ??= createSolanaRpc(typeof window === "undefined" ? getServerRpcUrl() : getRpcUrl()));
}

export async function fetchRent(rpc: Rpc): Promise<RentInfo> {
  const [tokenAccount, systemAccount] = await Promise.all([
    rpc.getMinimumBalanceForRentExemption(165n).send(),
    rpc.getMinimumBalanceForRentExemption(0n).send(),
  ]);
  return { tokenAccount: BigInt(tokenAccount), systemAccount: BigInt(systemAccount) };
}

export type LinkState = {
  link: Address;
  tokenAmount: bigint;
  lamports: bigint;
  tokenAccountExists: boolean;
  funding: { signature: string; sender: Address; memo: MemoQuote | null; blockTime: number | null } | null;
  /** The last transaction touching the link after funding (the claim or cancel), if any. */
  settledBy: { signature: string; blockTime: number | null } | null;
};

/** Reads everything about a claim link from the chain. On-chain data is untrusted: memos are parsed defensively. */
export async function readLink(rpc: Rpc, link: Address, mint: Address): Promise<LinkState> {
  const linkAta = await ata(link, mint);
  const [lamports, tokenAcc, sigs] = await Promise.all([
    rpc.getBalance(link, { commitment: "confirmed" }).send(),
    rpc.getAccountInfo(linkAta, { encoding: "base64", commitment: "confirmed" }).send(),
    allSignatures(rpc, link),
  ]);

  let tokenAmount = 0n;
  if (tokenAcc.value && tokenAcc.value.owner === TOKEN_PROGRAM_ADDRESS) {
    const data = Uint8Array.from(atob(tokenAcc.value.data[0]), (c) => c.charCodeAt(0));
    if (data.length === 165) tokenAmount = getTokenDecoder().decode(data).amount;
  }

  // The funding transaction is the link's very first successful transaction: the link address is random and unknown
  // until it is funded, so nobody can get in before it. Anyone can send dust afterwards, which is why we page all the
  // way back instead of trusting a window, and why the funding memo must parse.
  const ok = sigs.filter((s) => s.err === null);
  const oldest = ok[ok.length - 1];
  let funding: LinkState["funding"] = null;
  const memo = oldest?.memo ? parseMemo(oldest.memo) : null;
  if (oldest && memo) {
    const tx = await rpc
      .getTransaction(oldest.signature, { maxSupportedTransactionVersion: 1, encoding: "json", commitment: "confirmed" })
      .send();
    const sender = tx?.transaction.message.accountKeys[0];
    if (sender) {
      funding = {
        signature: oldest.signature,
        sender: address(sender),
        memo,
        blockTime: oldest.blockTime === null ? null : Number(oldest.blockTime),
      };
    }
  }
  const newest = ok[0];
  const settledBy =
    newest && oldest && newest.signature !== oldest.signature && tokenAmount === 0n
      ? { signature: newest.signature, blockTime: newest.blockTime === null ? null : Number(newest.blockTime) }
      : null;

  return { link, tokenAmount, lamports: BigInt(lamports.value), tokenAccountExists: !!tokenAcc.value, funding, settledBy };
}

async function allSignatures(rpc: Rpc, link: Address) {
  const out = [];
  let before: Signature | undefined;
  for (let page = 0; page < 20; page++) {
    const batch = await rpc.getSignaturesForAddress(link, { limit: 1000, before, commitment: "confirmed" }).send();
    out.push(...batch);
    if (batch.length < 1000) return out;
    before = batch[batch.length - 1].signature;
  }
  throw new Error("This link has too much activity to read safely.");
}

/**
 * Works out what a pasted address is. Exchanges often give a token account (an "ATA") as the deposit address; wallets
 * give an owner address. Either works, but a token account must be for the right mint.
 */
export async function resolveDestination(rpc: Rpc, input: string, mint: Address): Promise<Destination> {
  const addr = address(input.trim());
  const info = await rpc.getAccountInfo(addr, { encoding: "base64", commitment: "confirmed" }).send();
  if (info.value && info.value.owner === TOKEN_PROGRAM_ADDRESS) {
    const data = Uint8Array.from(atob(info.value.data[0]), (c) => c.charCodeAt(0));
    if (data.length !== 165) throw new Error("That address is a token mint, not a deposit address.");
    const acc = getTokenDecoder().decode(data);
    if (acc.mint !== mint) throw new Error("That deposit address is for a different coin. Make sure you copied the USDC address.");
    return { kind: "tokenAccount", tokenAccount: addr };
  }
  if (info.value && info.value.executable) throw new Error("That address is a program, not a wallet.");
  const destAta = await ata(addr, mint);
  const exists = await rpc.getAccountInfo(destAta, { encoding: "base64", commitment: "confirmed" }).send();
  return { kind: "owner", owner: addr, tokenAccountExists: !!exists.value };
}

/** v0 on purpose: exchange deposit indexers may not read v1 yet. No compute-budget instructions, so fee = 5000 lamports. */
export async function sendSigned(rpc: Rpc, feePayer: KeyPairSigner, ixs: Instruction[]): Promise<Signature> {
  const { value: blockhash } = await rpc.getLatestBlockhash({ commitment: "confirmed" }).send();
  const msg = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(feePayer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
    (m) => appendTransactionMessageInstructions(ixs, m),
  );
  const tx = await signTransactionMessageWithSigners(msg);
  const wire = getBase64EncodedWireTransaction(tx);
  const sim = await rpc.simulateTransaction(wire, { encoding: "base64", commitment: "confirmed" }).send();
  if (sim.value.err) throw new Error(`The network rejected this claim in simulation: ${JSON.stringify(sim.value.err, (_k, v) => (typeof v === "bigint" ? v.toString() : v))}`);
  await rpc.sendTransaction(wire, { encoding: "base64", preflightCommitment: "confirmed" }).send();
  const sig = getSignatureFromTransaction(tx);
  await confirm(rpc, sig);
  return sig;
}

export async function confirm(rpc: Rpc, sig: Signature, timeoutMs = 60_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const { value } = await rpc.getSignatureStatuses([sig]).send();
    const s = value[0];
    if (s?.err) throw new Error("The transaction failed on-chain.");
    if (s?.confirmationStatus === "confirmed" || s?.confirmationStatus === "finalized") return;
    await new Promise((r) => setTimeout(r, 1200));
  }
  throw new Error("Still waiting for the network to confirm. Check the explorer link before trying again.");
}
