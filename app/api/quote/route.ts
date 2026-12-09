import { CORRIDORS, getCorridor } from "@/lib/corridors";
import { exchangeDirectory, exchangeRates, onchainTokenPrice, simplePrice, soft, tickers } from "@/lib/coingecko/api";
import { buildQuote } from "@/lib/domain/quote";
import { pegCheck } from "@/lib/domain/peg";
import { getStable } from "@/lib/solana/config";
import { bad, json } from "@/lib/http";

const COIN = { USDC: "usd-coin", USDT: "tether" } as const;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const corridor = getCorridor(url.searchParams.get("fiat") ?? "IDR");
  if (!corridor) return bad(`Unsupported currency. Supported: ${CORRIDORS.map((c) => c.fiat).join(", ")}`);
  const token = url.searchParams.get("token") === "USDT" ? "USDT" : "USDC";
  const amount = Number(url.searchParams.get("amount") ?? "25");
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000) return bad("Amount must be between 0 and 100,000.");
  // The sender's own currency (what they earn in abroad), to show what this transfer costs them.
  const home = (url.searchParams.get("home") ?? "").toLowerCase();
  if (home && !/^[a-z]{3}$/.test(home)) return bad("home must be a 3-letter currency code.");

  // Peg is always checked against the mainnet mint: rates and prices are mainnet market data on every network.
  const mainnetMint = getStable(token, "mainnet")!.mint;
  const [tk, dir, ref, onchain, fx] = await Promise.all([
    soft(tickers(COIN[token], corridor.venues.map((v) => v.id))),
    soft(exchangeDirectory()),
    soft(simplePrice([COIN[token]], [corridor.fiat, "usd"])),
    soft(onchainTokenPrice([mainnetMint])),
    home && home !== "usd" ? soft(exchangeRates()) : Promise.resolve(null),
  ]);

  const referenceRate = ref.data?.[COIN[token]]?.[corridor.fiat.toLowerCase()];
  if (!tk.data || !referenceRate) {
    return json({ error: "CoinGecko data is unavailable right now. Please try again in a minute.", detail: tk.error ?? ref.error }, { status: 503 });
  }

  const quote = buildQuote({ amount, token, corridor, tickers: tk.data.tickers, exchanges: dir.data ?? {}, referenceRate });
  const onchainUsd = Number(onchain.data?.data.attributes.token_prices[mainnetMint] ?? NaN);
  const peg = pegCheck(Number.isFinite(onchainUsd) ? onchainUsd : null, ref.data?.[COIN[token]]?.usd ?? null);

  const usdPerToken = ref.data?.[COIN[token]]?.usd ?? null;
  const homeRate = fx?.data?.rates[home]?.value;
  const usdRate = fx?.data?.rates.usd?.value;
  const homeCost =
    home === "usd" && usdPerToken
      ? { code: "USD", perUsd: 1, cost: amount * usdPerToken }
      : homeRate && usdRate && usdPerToken
        ? { code: home.toUpperCase(), perUsd: homeRate / usdRate, cost: amount * usdPerToken * (homeRate / usdRate) }
        : null;

  return json({
    quote,
    peg,
    home: homeCost,
    corridor: { fiat: corridor.fiat, country: corridor.country, flag: corridor.flag, locale: corridor.locale },
    sources: [tk.source, ref.source, dir.source, onchain.source, fx?.source].filter(Boolean),
    asOf: new Date().toISOString(),
  });
}
