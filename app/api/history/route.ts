import { getCorridor } from "@/lib/corridors";
import { marketChart } from "@/lib/coingecko/api";
import { rateVerdict } from "@/lib/domain/percentile";
import { bad, json } from "@/lib/http";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const corridor = getCorridor(url.searchParams.get("fiat") ?? "IDR");
  if (!corridor) return bad("Unsupported currency.");
  const days = url.searchParams.get("days") === "365" ? 365 : 90;
  const coin = url.searchParams.get("token") === "USDT" ? "tether" : "usd-coin";
  try {
    const r = await marketChart(coin, corridor.fiat, days);
    const prices = r.data.prices;
    const current = Number(url.searchParams.get("rate")) || prices[prices.length - 1]?.[1];
    return json({ prices, verdict: current ? rateVerdict(prices, current, corridor.fiat) : null, source: r.source });
  } catch {
    return json({ error: "Rate history is unavailable right now." }, { status: 503 });
  }
}
