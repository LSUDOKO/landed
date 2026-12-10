import { getNetwork } from "@/lib/solana/config";

/** Solana Actions (Blinks) plumbing: every response, errors included, must carry these headers. */
const CHAIN = { mainnet: "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp", devnet: "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1" } as const;

export function actionHeaders(): HeadersInit {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids",
    "Access-Control-Expose-Headers": "X-Action-Version, X-Blockchain-Ids",
    "X-Action-Version": "2.1.3",
    "X-Blockchain-Ids": CHAIN[getNetwork()],
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
}

export const actionJson = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: actionHeaders() });
/** The spec's error shape: a message the wallet shows to the person. */
export const actionError = (message: string, status = 400) => actionJson({ message }, status);
