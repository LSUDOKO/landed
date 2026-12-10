import { describe, expect, it } from "vitest";
import tickers from "../fixtures/tickers-usd-coin-idr-venues.json";
import usdtTickers from "../fixtures/tickers-tether-idr-venues.json";
import simple from "../fixtures/simple-price.json";
import chart from "../fixtures/market-chart-usdc-idr-90d.json";
import { buildQuote, usdcForTarget } from "@/lib/domain/quote";
import { rateVerdict } from "@/lib/domain/percentile";
import { pegCheck } from "@/lib/domain/peg";
import { encodeMemo, parseMemo } from "@/lib/domain/memo";
import { toBaseUnits, formatFiat } from "@/lib/domain/money";
import { getCorridor, isSendable } from "@/lib/corridors";
import type { Ticker } from "@/lib/coingecko/types";

const idr = getCorridor("IDR")!;
const exchanges = {
  indodax: { name: "Indodax", trustScore: 3, country: "Indonesia" },
  toko_crypto: { name: "Tokocrypto", trustScore: 5, country: "Indonesia" },
  bittime: { name: "Bittime", trustScore: 7, country: "Indonesia" },
};

describe("quote engine on real CoinGecko tickers (9 Dec 2026)", () => {
  const q = buildQuote({
    amount: 25,
    token: "USDC",
    corridor: idr,
    tickers: tickers.tickers as Ticker[],
    exchanges,
    referenceRate: simple["usd-coin"].idr,
  });

  it("keeps only USDC/IDR markets of Indonesian venues, one per venue", () => {
    expect(q.routes.map((r) => r.venueId).sort()).toEqual(["bittime", "indodax", "toko_crypto"]);
    expect(q.routes.every((r) => r.pair === "USDC/IDR")).toBe(true);
  });

  it("applies half the spread when reported and labels null spread as last-trade", () => {
    const toko = q.routes.find((r) => r.venueId === "toko_crypto")!;
    expect(toko.rateBasis).toBe("bid");
    expect(toko.rate).toBeCloseTo(18433 * (1 - 0.015425 / 200), 6);
    const indodax = q.routes.find((r) => r.venueId === "indodax")!;
    expect(indodax.rateBasis).toBe("last");
    expect(indodax.spreadPct).toBeNull();
    expect(indodax.depthOk).toBeNull();
    expect(indodax.warnings.join(" ")).toMatch(/Spread not reported/);
  });

  it("deducts only verified fees and flags the Rp100.000 withdrawal minimum", () => {
    const indodax = q.routes.find((r) => r.venueId === "indodax")!;
    expect(indodax.withdrawalFee).toBe(10_000);
    expect(indodax.net).toBeCloseTo(25 * 18412 - 10_000, 6);
    expect(indodax.warnings.join(" ")).not.toMatch(/minimum bank withdrawal/);
    const small = buildQuote({ amount: 5, token: "USDC", corridor: idr, tickers: tickers.tickers as Ticker[], exchanges, referenceRate: simple["usd-coin"].idr });
    expect(small.routes.find((r) => r.venueId === "indodax")!.warnings.join(" ")).toMatch(/minimum bank withdrawal/);
    expect(q.routes.find((r) => r.venueId === "bittime")!.withdrawalFee).toBeNull();
  });

  it("separates best reachable over Solana from best overall", () => {
    expect(q.bestReachable?.venueId).toBe("indodax");
    expect(q.routes[0].rate).toBeGreaterThanOrEqual(q.routes[1].rate);
    expect(q.bestOverall?.reachable).toBe(false);
  });

  it("drops stale, anomalous and outlier markets", () => {
    const bad = [
      { ...tickers.tickers[0], is_stale: true },
      { ...tickers.tickers[2], last: 30000 },
    ] as Ticker[];
    const q2 = buildQuote({ amount: 10, token: "USDC", corridor: idr, tickers: bad, exchanges, referenceRate: 18365 });
    expect(q2.routes).toHaveLength(0);
    expect(q2.bestReachable).toBeNull();
  });

  it("USDT markets rank but are not reachable (no verified Solana USDT venue)", () => {
    const q3 = buildQuote({ amount: 25, token: "USDT", corridor: idr, tickers: usdtTickers.tickers as Ticker[], exchanges, referenceRate: simple.tether.idr });
    expect(q3.routes.length).toBeGreaterThan(0);
    expect(q3.bestReachable).toBeNull();
    expect(isSendable(idr, "USDT")).toBe(false);
    expect(isSendable(idr, "USDC")).toBe(true);
  });
});

describe("rate percentile", () => {
  const series = chart.prices as [number, number][];
  it("gives a verdict from the real 90-day series", () => {
    const v = rateVerdict(series, 18412, "IDR")!;
    expect(v.days).toBeGreaterThanOrEqual(89);
    expect(v.percentile).toBeGreaterThanOrEqual(0);
    expect(v.percentile).toBeLessThanOrEqual(100);
    expect(rateVerdict(series, v.max + 1, "IDR")!.tone).toBe("good");
    expect(rateVerdict(series, v.min - 1, "IDR")!.tone).toBe("poor");
  });
  it("refuses to judge a tiny series", () => {
    expect(rateVerdict(series.slice(0, 3), 1, "IDR")).toBeNull();
  });
});

describe("peg", () => {
  it("flags a depeg", () => {
    expect(pegCheck(0.9998, 0.9997)!.ok).toBe(true);
    expect(pegCheck(0.985, 0.9997)!.ok).toBe(false);
    expect(pegCheck(null, 1)).toBeNull();
  });
});

describe("memo", () => {
  it("round-trips and rejects junk", () => {
    const m = { fiat: "IDR", rate: 18412.5, venue: "indodax", token: "USDC" as const, amount: 25_000_000n, ts: 1765280000 };
    expect(parseMemo(`[67] ${encodeMemo(m)}`)).toEqual(m);
    expect(parseMemo("landed:1|IDR|x|indodax|USDC|1|1765280000")).toBeNull();
    expect(parseMemo("hello")).toBeNull();
    expect(() => encodeMemo({ ...m, venue: "<script>" })).toThrow();
  });
});

describe("money", () => {
  it("parses amounts exactly", () => {
    expect(toBaseUnits("25", 6)).toBe(25_000_000n);
    expect(toBaseUnits("0,5", 6)).toBe(500_000n);
    expect(toBaseUnits("1.1234567", 6)).toBeNull();
    expect(toBaseUnits("-1", 6)).toBeNull();
    expect(formatFiat(460300, "IDR", "id-ID")).toMatch(/460\.300/);
  });
});

describe("local premium markets", () => {
  it("keeps venues that agree with each other even when far above the global rate", async () => {
    const { buildQuote } = await import("@/lib/domain/quote");
    const { getCorridor } = await import("@/lib/corridors");
    const corridor = getCorridor("INR")!;
    const mk = (id: string, last: number) => ({
      base: "USDC",
      target: "INR",
      market: { name: id, identifier: id, has_trading_incentive: false },
      last,
      volume: 1000,
      bid_ask_spread_percentage: 0.2,
      trust_score: null,
      is_stale: false,
      is_anomaly: false,
      last_traded_at: new Date().toISOString(),
      cost_to_move_up_usd: 5000,
      cost_to_move_down_usd: 5000,
      converted_last: { usd: 1 },
      trade_url: null,
    });
    const ids = corridor.venues.map((v) => v.id);
    const q = buildQuote({
      amount: 25,
      token: "USDC",
      corridor,
      tickers: [mk(ids[0], 101), mk(ids[1], 100.5), mk(ids[2], 140)] as never,
      exchanges: {},
      referenceRate: 92.5,
    });
    const kept = q.routes.map((r) => r.venueId);
    expect(kept).toContain(ids[0]);
    expect(kept).toContain(ids[1]);
    expect(kept).not.toContain(ids[2]);
  });
});

describe("memo in program logs", () => {
  it("parses the quoted form the SPL Memo program logs", async () => {
    const { parseMemo } = await import("@/lib/domain/memo");
    const m = parseMemo('Program log: Memo (len 52): "landed:1|IDR|18400|indodax|USDC|2500000|1765280000"');
    expect(m?.rate).toBe(18400);
    expect(m?.amount).toBe(2_500_000n);
  });
});

describe("they-get-exactly: dollars for a local target", () => {
  const route = { rate: 18_449, withdrawalFee: 10_000 };
  it("covers the target and the bank fee, rounded up to the cent", () => {
    const usdc = usdcForTarget(500_000, route)!;
    expect(usdc).toBe(27.65);
    expect(usdc * route.rate - route.withdrawalFee).toBeGreaterThanOrEqual(500_000);
    // one cent less would leave them short
    expect((usdc - 0.01) * route.rate - route.withdrawalFee).toBeLessThan(500_000);
  });
  it("does not add a cent when the division is already exact", () => {
    expect(usdcForTarget(20_000, { rate: 20_000, withdrawalFee: null })).toBe(1);
  });
  it("returns null for nonsense instead of a number", () => {
    expect(usdcForTarget(0, route)).toBeNull();
    expect(usdcForTarget(NaN, route)).toBeNull();
    expect(usdcForTarget(500_000, { rate: 0, withdrawalFee: null })).toBeNull();
  });
});
