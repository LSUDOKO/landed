import { address, type Address } from "@solana/kit";

export type Network = "mainnet" | "devnet";
export type StableSymbol = "USDC" | "USDT";

export type StableToken = {
  symbol: StableSymbol;
  coingeckoId: "usd-coin" | "tether";
  mint: Address;
  decimals: number;
};

// Mint addresses: Circle docs (developers.circle.com/stablecoins/usdc-contract-addresses), Tether for USDT.
const MINTS: Record<Network, Partial<Record<StableSymbol, StableToken>>> = {
  mainnet: {
    USDC: { symbol: "USDC", coingeckoId: "usd-coin", mint: address("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"), decimals: 6 },
    USDT: { symbol: "USDT", coingeckoId: "tether", mint: address("Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB"), decimals: 6 },
  },
  devnet: {
    USDC: { symbol: "USDC", coingeckoId: "usd-coin", mint: address("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"), decimals: 6 },
  },
};

export function getNetwork(): Network {
  return process.env.NEXT_PUBLIC_SOLANA_NETWORK === "mainnet" ? "mainnet" : "devnet";
}

export function getStable(symbol: StableSymbol, network: Network = getNetwork()): StableToken | null {
  return MINTS[network][symbol] ?? null;
}

export function findStableByMint(mint: string, network: Network = getNetwork()): StableToken | null {
  return Object.values(MINTS[network]).find((t) => t?.mint === mint) ?? null;
}

export function getRpcUrl(network: Network = getNetwork()): string {
  const fallback = network === "mainnet" ? "https://api.mainnet-beta.solana.com" : "https://api.devnet.solana.com";
  const custom = process.env.NEXT_PUBLIC_SOLANA_RPC_URL;
  // Never pair a devnet app with a mainnet RPC (or the reverse): the mints and the money would not match.
  const other = network === "mainnet" ? "devnet" : "mainnet";
  return custom && !custom.includes(other) ? custom : fallback;
}

/**
 * RPC for code that runs on the server (the Solana Action builds transactions there). Public cluster RPCs refuse
 * requests from cloud hosts, so the server can be given its own endpoint in SOLANA_RPC_URL (a secret: it is never
 * sent to the browser). Same guard as above: an endpoint for the other network is ignored.
 */
export function getServerRpcUrl(network: Network = getNetwork()): string {
  const own = process.env.SOLANA_RPC_URL;
  const other = network === "mainnet" ? "devnet" : "mainnet";
  return own && !own.includes(other) ? own : getRpcUrl(network);
}

export function walletChain(network: Network = getNetwork()) {
  return network === "mainnet" ? ("solana:mainnet" as const) : ("solana:devnet" as const);
}

export function explorerTx(signature: string, network: Network = getNetwork()): string {
  return `https://solscan.io/tx/${signature}${network === "devnet" ? "?cluster=devnet" : ""}`;
}

export function explorerAccount(addr: string, network: Network = getNetwork()): string {
  return `https://solscan.io/account/${addr}${network === "devnet" ? "?cluster=devnet" : ""}`;
}
