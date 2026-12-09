import type { Ticker } from "@/lib/coingecko/types";
import type { Corridor } from "@/lib/corridors";

export type ExchangeInfo = { name: string; trustScore: number | null; country: string | null };

export type Route = {
  venueId: string;
  venueName: string;
  trustScore: number | null;
  pair: string;
  lastPrice: number;
  /** Null when CoinGecko does not report a spread for this market. */
  spreadPct: number | null;
  /** "bid" = last price minus half the reported spread; "last" = last traded price because no spread is reported. */
  rateBasis: "bid" | "last";
  rate: number;
  /** Fiat received at `rate`, before any cash-out fee. */
  gross: number;
  /** Bank-withdrawal fee when verified, otherwise null ("not included"). */
  withdrawalFee: number | null;
  net: number;
  /** USD needed to move this market's price down 2%; null when not reported. */
  depthUsd: number | null;
  /** True when the amount is under 2% depth, false when above, null when depth is unknown. */
  depthOk: boolean | null;
  vsReferencePct: number;
  reachable: boolean;
  lastTradedAt: string;
  tradeUrl: string | null;
  warnings: string[];
};

export type Quote = {
  fiat: string;
  token: "USDC" | "USDT";
  amount: number;
  referenceRate: number;
  routes: Route[];
  bestReachable: Route | null;
  bestOverall: Route | null;
  /** Extra fiat the recipient gets by using the best reachable route instead of the worst listed one. */
  spreadAcrossVenues: number | null;
};

/** Markets further than this from the reference price are treated as broken data and dropped. */
const OUTLIER_PCT = 10;

export function buildQuote(args: {
  amount: number;
  token: "USDC" | "USDT";
  corridor: Corridor;
  tickers: Ticker[];
  exchanges: Record<string, ExchangeInfo>;
  referenceRate: number;
}): Quote {
  const { amount, token, corridor, tickers, exchanges, referenceRate } = args;
  const venueIds = new Set(corridor.venues.map((v) => v.id));
  const best = new Map<string, Route>();

  for (const t of tickers) {
    if (t.base !== token || t.target !== corridor.fiat) continue;
    if (t.is_stale || t.is_anomaly || !(t.last > 0)) continue;
    const venueId = t.market.identifier;
    if (!venueIds.has(venueId)) continue;
    if (Math.abs((t.last / referenceRate - 1) * 100) > OUTLIER_PCT) continue;

    const venue = corridor.venues.find((v) => v.id === venueId)!;
    const spreadPct = typeof t.bid_ask_spread_percentage === "number" ? t.bid_ask_spread_percentage : null;
    const rate = spreadPct === null ? t.last : t.last * (1 - spreadPct / 200);
    const gross = amount * rate;
    const withdrawalFee = venue.fees?.bankWithdrawal ?? null;
    const depthUsd = typeof t.cost_to_move_down_usd === "number" ? t.cost_to_move_down_usd : null;
    const reachable = venue.solanaDeposits.some((d) => d.token === token);

    const warnings: string[] = [];
    if (spreadPct === null) warnings.push("Spread not reported: shown at last traded price.");
    if (depthUsd === null) warnings.push("Order-book depth not reported.");
    else if (amount > depthUsd) warnings.push("Amount is larger than this market's 2% depth: the rate may slip.");
    if (venue.fees?.minOrder && gross < venue.fees.minOrder) warnings.push("Below this venue's minimum order.");
    if (venue.fees?.minWithdrawal && gross - (withdrawalFee ?? 0) < venue.fees.minWithdrawal)
      warnings.push("Below this venue's minimum bank withdrawal: it can't be cashed out on its own.");

    const route: Route = {
      venueId,
      venueName: exchanges[venueId]?.name ?? t.market.name,
      trustScore: exchanges[venueId]?.trustScore ?? null,
      pair: `${t.base}/${t.target}`,
      lastPrice: t.last,
      spreadPct,
      rateBasis: spreadPct === null ? "last" : "bid",
      rate,
      gross,
      withdrawalFee,
      net: gross - (withdrawalFee ?? 0),
      depthUsd,
      depthOk: depthUsd === null ? null : amount <= depthUsd,
      vsReferencePct: (rate / referenceRate - 1) * 100,
      reachable,
      lastTradedAt: t.last_traded_at,
      tradeUrl: t.trade_url,
      warnings,
    };
    // One route per venue: keep the better market if a venue lists the pair twice.
    const prev = best.get(venueId);
    if (!prev || route.rate > prev.rate) best.set(venueId, route);
  }

  // Rank by rate, not net: fees are only known for some venues, so netting them would penalise the venues we verified.
  const routes = [...best.values()].sort((a, b) => b.rate - a.rate);
  const bestReachable = routes.find((r) => r.reachable) ?? null;
  return {
    fiat: corridor.fiat,
    token,
    amount,
    referenceRate,
    routes,
    bestReachable,
    bestOverall: routes[0] ?? null,
    spreadAcrossVenues: routes.length > 1 ? routes[0].gross - routes[routes.length - 1].gross : null,
  };
}
