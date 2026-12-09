import type { OnchainTokenInfo } from "@/lib/coingecko/types";

/**
 * How much more the swap costs than CoinGecko's market price for the same USDC.
 * `tokensIn` is what Jupiter asks for, `priceUsd` is CoinGecko's price per token, `usdcOut` is the exact USDC received.
 */
export function swapPremiumPct(tokensIn: number, priceUsd: number, usdcOut: number): number | null {
  if (!(tokensIn > 0 && priceUsd > 0 && usdcOut > 0)) return null;
  return ((tokensIn * priceUsd) / usdcOut - 1) * 100;
}

/** `reasons` change the level; `notes` are checks with no result, shown but never read as "safe". */
export type Safety = { level: "ok" | "caution" | "danger"; reasons: string[]; notes: string[] };

/** Plain-language reading of CoinGecko's on-chain token checks. "unknown" is never treated as safe. */
export function classifySafety(a: OnchainTokenInfo["data"]["attributes"] | null): Safety {
  if (!a) return { level: "caution", reasons: ["CoinGecko has no safety data for this token."], notes: [] };
  const reasons: string[] = [];
  const notes: string[] = [];
  let level: Safety["level"] = "ok";
  const raise = (l: Safety["level"], why: string) => {
    reasons.push(why);
    if (l === "danger" || (l === "caution" && level === "ok")) level = l;
  };
  if (a.is_honeypot === "yes") raise("danger", "Flagged as a honeypot: it may be impossible to sell.");
  else if (a.is_honeypot !== "no") notes.push("The honeypot check has no result for this token.");
  if (a.mint_authority === "yes") raise("caution", "Its issuer can still create more tokens.");
  if (a.freeze_authority === "yes") raise("caution", "Its issuer can freeze holders' tokens.");
  if (a.gt_score !== null && a.gt_score < 30) raise("caution", `Low GeckoTerminal score (${Math.round(a.gt_score)}/100).`);
  const top10 = Number(a.holders?.distribution_percentage?.top_10 ?? NaN);
  if (top10 > 80) raise("caution", `The top 10 holders own ${top10.toFixed(0)}% of it.`);
  return { level, reasons, notes };
}

/**
 * Lamports a sender paying with SOL needs: the most the swap may take, the link's own SOL, a temporary
 * wrapped-SOL account, and the fees of two transactions (swap and link).
 */
export function solNeededForSwap(a: { maxIn: bigint; linkSol: bigint; tokenAccountRent: bigint; priorityFee: bigint; inputIsSol: boolean }): bigint {
  const fees = 2n * 5_000n + a.priorityFee;
  return (a.inputIsSol ? a.maxIn + a.tokenAccountRent : 0n) + a.linkSol + a.tokenAccountRent + fees;
}
