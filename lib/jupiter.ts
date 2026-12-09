import "server-only";

/** Jupiter's keyless Swap API. v1 honours swapMode=ExactOut; keep every call on this one base. */
export const JUPITER_BASE = "https://lite-api.jup.ag/swap/v1";

export type JupiterQuote = {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: "ExactIn" | "ExactOut";
  priceImpactPct: string;
  routePlan: { swapInfo: { label?: string } }[];
  [k: string]: unknown;
};

export class NoRouteError extends Error {}

/** A quote that delivers exactly `usdcUnits` of `outputMint` (mainnet USDC) for whatever `inputMint` it costs. */
export async function exactOutQuote(inputMint: string, outputMint: string, usdcUnits: bigint): Promise<JupiterQuote> {
  const qs = new URLSearchParams({
    inputMint,
    outputMint,
    amount: usdcUnits.toString(),
    swapMode: "ExactOut",
    slippageBps: "50",
    restrictIntermediateTokens: "true",
  });
  const r = await fetch(`${JUPITER_BASE}/quote?${qs}`, { headers: { accept: "application/json" } });
  const body = await r.json().catch(() => null);
  if (!r.ok || !body?.inAmount) throw new NoRouteError(body?.error ?? `Jupiter returned ${r.status}`);
  return body as JupiterQuote;
}

export type JupiterSwap = { swapTransaction: string; lastValidBlockHeight: number; prioritizationFeeLamports?: number };

export async function buildSwap(quoteResponse: JupiterQuote, userPublicKey: string): Promise<JupiterSwap> {
  const r = await fetch(`${JUPITER_BASE}/swap`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ quoteResponse, userPublicKey, wrapAndUnwrapSol: true, dynamicComputeUnitLimit: true }),
  });
  const body = await r.json().catch(() => null);
  if (!r.ok || !body?.swapTransaction) throw new Error(body?.error ?? `Jupiter could not build the swap (${r.status}).`);
  return body as JupiterSwap;
}
