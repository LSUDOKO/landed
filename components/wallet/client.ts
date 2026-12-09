"use client";
import { createClient } from "@solana/kit";
import { solanaRpc } from "@solana/kit-plugin-rpc";
import { walletSigner } from "@solana/kit-plugin-wallet";
import { getRpcUrl, walletChain } from "@/lib/solana/config";

function make() {
  // Fund transactions use v0: they deposit into a link that later sweeps to an exchange, and v1 gains nothing here.
  return createClient()
    .use(walletSigner({ chain: walletChain(), autoConnect: true }))
    .use(solanaRpc({ rpcUrl: getRpcUrl(), transactionConfig: { version: 0 } }));
}

export type AppClient = Awaited<ReturnType<typeof make>>;

let instance: ReturnType<typeof make> | null = null;
/** Browser-only singleton. Never call during server rendering. */
export function getWalletClient() {
  return (instance ??= make());
}
