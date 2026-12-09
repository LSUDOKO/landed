import { getCorridor } from "@/lib/corridors";
import { marketChartRange } from "@/lib/coingecko/api";
import { bad, json } from "@/lib/http";

/** Reference rate closest to a moment (e.g. when a link was claimed), from /market_chart/range. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const corridor = getCorridor(url.searchParams.get("fiat") ?? "");
  const ts = Number(url.searchParams.get("ts"));
  if (!corridor || !Number.isFinite(ts) || ts < 1_500_000_000) return bad("Need fiat and ts (unix seconds).");
  const coin = url.searchParams.get("token") === "USDT" ? "tether" : "usd-coin";
  const now = Date.now() / 1000;
  const to = Math.min(ts + 3 * 3600, now);
  try {
    const r = await marketChartRange(coin, corridor.fiat, ts - 3 * 3600, to);
    const p = r.data.prices;
    if (!p.length) return json({ rate: null, source: r.source });
    const nearest = p.reduce((a, b) => (Math.abs(b[0] / 1000 - ts) < Math.abs(a[0] / 1000 - ts) ? b : a));
    return json({ rate: nearest[1], at: new Date(nearest[0]).toISOString(), source: r.source });
  } catch {
    return json({ error: "Historical rate is unavailable right now." }, { status: 503 });
  }
}
