import { isAddress } from "@solana/kit";
import { onchainToken, onchainTokenInfo, simplePrice, soft } from "@/lib/coingecko/api";
import { WSOL } from "@/lib/tokens";
import { classifySafety, swapPremiumPct } from "@/lib/domain/swap";
import { exactOutQuote, NoRouteError } from "@/lib/jupiter";
import { getStable } from "@/lib/solana/config";
import { bad, json } from "@/lib/http";

/**
 * What paying with another token costs: Jupiter's exact-USDC-out quote, CoinGecko's market price for the same
 * token (to show the swap's markup), and CoinGecko's on-chain safety checks. Always mainnet data.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const mint = url.searchParams.get("mint") ?? "";
  const units = BigInt(/^\d{1,12}$/.test(url.searchParams.get("usdc") ?? "") ? url.searchParams.get("usdc")! : "0");
  if (!isAddress(mint)) return bad("mint must be a Solana token address.");
  if (units <= 0n) return bad("usdc must be a positive amount in base units.");
  const usdc = getStable("USDC", "mainnet")!;
  if (mint === usdc.mint) return bad("That is USDC already: pay with USDC directly.");

  const [quote, token, info] = await Promise.all([
    exactOutQuote(mint, usdc.mint, units).catch((e: unknown) => e as Error),
    soft(onchainToken(mint)),
    soft(onchainTokenInfo(mint)),
  ]);
  const t = token.data?.data.attributes ?? null;
  const safety = classifySafety(info.data?.data.attributes ?? null);
  const base = { token: t && { symbol: t.symbol, name: t.name, decimals: t.decimals, image: t.image_url }, safety, sources: [token.source, info.source].filter(Boolean) };

  if (quote instanceof Error) {
    const msg = quote instanceof NoRouteError ? `Jupiter has no route that pays exactly ${Number(units) / 1e6} USDC for this token.` : "Jupiter is unreachable right now.";
    return json({ ...base, error: msg }, { status: quote instanceof NoRouteError ? 422 : 502 });
  }

  // Reference price: CoinGecko's aggregated price across all markets when the token is listed (wrapped SOL is
  // priced as SOL), else the on-chain DEX price.
  const coinId = mint === WSOL ? "solana" : t?.coingecko_coin_id;
  const agg = coinId ? await soft(simplePrice([coinId], ["usd"])) : null;
  const aggUsd = coinId ? agg?.data?.[coinId]?.usd : undefined;
  const priceUsd = aggUsd ?? (t?.price_usd ? Number(t.price_usd) : null);
  const priceSource = aggUsd ? "CoinGecko market price" : "CoinGecko on-chain DEX price";
  if (agg?.source) base.sources.push(agg.source);
  const decimals = t?.decimals ?? null;
  const tokensIn = decimals !== null ? Number(quote.inAmount) / 10 ** decimals : null;
  return json({
    ...base,
    inAmount: quote.inAmount,
    maxIn: quote.otherAmountThreshold,
    tokensIn,
    priceUsd,
    priceSource,
    premiumPct: tokensIn !== null && priceUsd !== null ? swapPremiumPct(tokensIn, priceUsd, Number(units) / 1e6) : null,
    priceImpactPct: Number(quote.priceImpactPct),
    route: [...new Set(quote.routePlan.map((r) => r.swapInfo.label).filter(Boolean))],
    quote,
  });
}
