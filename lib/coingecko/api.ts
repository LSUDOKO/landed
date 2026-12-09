import "server-only";
import { cgGet, type Source, type Sourced } from "./client";
import type { Exchange, ExchangeRates, MarketChart, OnchainToken, OnchainTokenInfo, OnchainTokenPrice, SimplePrice, TickersResponse } from "./types";
import type { ExchangeInfo } from "@/lib/domain/quote";

/** Every CoinGecko endpoint Landed uses, with its cache TTL. */

export async function exchangeDirectory(): Promise<Sourced<Record<string, ExchangeInfo>>> {
  const r = await cgGet<Exchange[]>("/exchanges", { per_page: 250, page: 1 }, { ttlSeconds: 3600 });
  const map: Record<string, ExchangeInfo> = {};
  for (const e of r.data) map[e.id] = { name: e.name, trustScore: e.trust_score, country: e.country };
  return { data: map, source: r.source };
}

export function tickers(coinId: string, exchangeIds: string[]) {
  return cgGet<TickersResponse>(
    `/coins/${coinId}/tickers`,
    { exchange_ids: exchangeIds.join(","), depth: true, include_exchange_logo: false },
    // Short: the claim page refreshes every 15 s to show the value moving.
    { ttlSeconds: 15 },
  );
}

export function simplePrice(ids: string[], vs: string[]) {
  return cgGet<SimplePrice>(
    "/simple/price",
    { ids: ids.join(","), vs_currencies: vs.map((v) => v.toLowerCase()).join(","), include_last_updated_at: true },
    { ttlSeconds: 30 },
  );
}

export function exchangeRates() {
  return cgGet<ExchangeRates>("/exchange_rates", {}, { ttlSeconds: 300 });
}

export function marketChart(coinId: string, vs: string, days: number) {
  return cgGet<MarketChart>(`/coins/${coinId}/market_chart`, { vs_currency: vs.toLowerCase(), days, interval: "daily" }, { ttlSeconds: 3600 });
}

export function marketChartRange(coinId: string, vs: string, fromSec: number, toSec: number) {
  const recent = Date.now() / 1000 - toSec < 3600;
  return cgGet<MarketChart>(
    `/coins/${coinId}/market_chart/range`,
    { vs_currency: vs.toLowerCase(), from: Math.floor(fromSec), to: Math.ceil(toSec) },
    { ttlSeconds: recent ? 120 : 86_400 },
  );
}

export function onchainTokenPrice(addresses: string[]) {
  return cgGet<OnchainTokenPrice>(`/onchain/simple/networks/solana/token_price/${addresses.join(",")}`, {}, { ttlSeconds: 30 });
}

export function onchainToken(mint: string) {
  return cgGet<OnchainToken>(`/onchain/networks/solana/tokens/${mint}`, {}, { ttlSeconds: 30 });
}

export function onchainTokenInfo(mint: string) {
  return cgGet<OnchainTokenInfo>(`/onchain/networks/solana/tokens/${mint}/info`, {}, { ttlSeconds: 3600 });
}

/** Run a CoinGecko call and turn a failure into `null` plus a note, so one missing piece never blanks the page. */
export async function soft<T>(p: Promise<Sourced<T>>): Promise<{ data: T | null; source: Source | null; error?: string }> {
  try {
    const r = await p;
    return { data: r.data, source: r.source };
  } catch (e) {
    return { data: null, source: null, error: e instanceof Error ? e.message : "unavailable" };
  }
}
