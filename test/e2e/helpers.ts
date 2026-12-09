import { readFileSync } from "node:fs";
import { createClient, createSolanaRpc, createKeyPairSignerFromPrivateKeyBytes, getBase58Encoder, type Address, type KeyPairSigner } from "@solana/kit";
import { solanaRpc } from "@solana/kit-plugin-rpc";
import { signer } from "@solana/kit-plugin-signer";
import { getTransferSolInstruction } from "@solana-program/system";
import { ata, buildFundLinkInstructions } from "@/lib/solana/claimLink";
import { fetchRent } from "@/lib/solana/chain";
import { encodeMemo } from "@/lib/domain/memo";
import { getStable } from "@/lib/solana/config";
import { newLinkSeed, seedToFragment, signerFromSeed } from "@/lib/solana/secret";
import { STATE_FILE } from "./global-setup";

export const RPC_URL = "http://127.0.0.1:8899";
export const rpc = createSolanaRpc(RPC_URL);
export const usdc = getStable("USDC", "devnet")!;

export async function sender(): Promise<KeyPairSigner> {
  const { senderSeed } = JSON.parse(readFileSync(STATE_FILE, "utf8"));
  return createKeyPairSignerFromPrivateKeyBytes(new Uint8Array(getBase58Encoder().encode(senderSeed)));
}

/** Same planner path the browser wallet uses (plugin client, v0), minus the wallet popup. */
function clientFor(kp: KeyPairSigner) {
  return createClient().use(signer(kp)).use(solanaRpc({ rpcUrl: RPC_URL, transactionConfig: { version: 0 } }));
}

export async function fundLink(from: KeyPairSigner, amount: bigint) {
  const seed = newLinkSeed();
  const link = await signerFromSeed(seed);
  const rent = await fetchRent(rpc);
  const memo = encodeMemo({ fiat: "IDR", rate: 18400, venue: "indodax", token: "USDC", amount, ts: Math.floor(Date.now() / 1000) });
  const ixs = await buildFundLinkInstructions({ sender: from, link: link.address, mint: usdc.mint, decimals: 6, amount, memo, rent });
  const res = await clientFor(from).sendTransaction(ixs);
  return { secret: seedToFragment(seed), link: link.address, signature: String(res.context.signature) };
}

export async function sendSol(from: KeyPairSigner, to: Address, amount: bigint) {
  await clientFor(from).sendTransaction([getTransferSolInstruction({ source: from, destination: to, amount })]);
}

export async function usdcOf(owner: Address): Promise<bigint> {
  const r = await rpc.getTokenAccountBalance(await ata(owner, usdc.mint), { commitment: "confirmed" }).send().catch(() => null);
  return r ? BigInt(r.value.amount) : 0n;
}

export async function solOf(a: Address): Promise<bigint> {
  return BigInt((await rpc.getBalance(a, { commitment: "confirmed" }).send()).value);
}
