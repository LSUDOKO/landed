"use client";
import useSWR from "swr";
import { fetcher, type HistoryResponse, type QuoteResponse } from "@/lib/api-types";
import { formatFiat, formatPct } from "@/lib/domain/money";
import { Guilloche } from "./Guilloche";
import { Provenance } from "./Provenance";
import { Sparkline } from "./Sparkline";

export function useQuote(fiat: string, amount: number, token: "USDC" | "USDT" = "USDC", home?: string, refreshMs = 30_000) {
  const ok = amount > 0 && amount <= 100_000;
  const h = home ? `&home=${home}` : "";
  return useSWR<QuoteResponse>(ok ? `/api/quote?fiat=${fiat}&amount=${amount}&token=${token}${h}` : null, fetcher, {
    refreshInterval: refreshMs,
    keepPreviousData: true,
  });
}

/** The landed figure, every venue, the peg check and the "good day?" meter for one amount and corridor. */
export function QuoteView({
  fiat,
  amount,
  home,
  showVenues = true,
}: {
  fiat: string;
  amount: number;
  home?: string;
  showVenues?: boolean;
}) {
  const { data, error, isLoading } = useQuote(fiat, amount, "USDC", home);
  const best = data?.quote.bestReachable ?? null;
  const { data: hist } = useSWR<HistoryResponse>(
    best ? `/api/history?fiat=${fiat}&rate=${best.rate.toFixed(4)}` : null,
    fetcher,
    { revalidateOnFocus: false },
  );

  if (error && !data) {
    return <p className="notice danger">{error.message}</p>;
  }
  if (isLoading || !data) {
    return (
      <div className="note-panel" aria-busy="true">
        <Guilloche />
        <div className="skeleton" style={{ height: "4rem", opacity: 0.3 }} />
      </div>
    );
  }
  const { quote, corridor, peg } = data;
  const fmt = (v: number) => formatFiat(v, fiat, corridor.locale);
  const others = quote.routes.filter((r) => r.venueId !== best?.venueId);

  return (
    <div className="stack" style={{ ["--gap" as string]: "1.25rem" }}>
      <section className="note-panel" aria-live="polite">
        <Guilloche />
        {best ? (
          <>
            <p className="caption">
              {corridor.flag} {quote.amount} {quote.token}
              {data.home && data.home.code !== "USD"
                ? ` (${new Intl.NumberFormat(undefined, { style: "currency", currency: data.home.code }).format(data.home.cost)} where you are)`
                : ""}{" "}
              becomes, at {best.venueName}
            </p>
            <p className="figure">{fmt(best.withdrawalFee !== null ? best.net : best.gross)}</p>
            <p className="caption">
              {best.withdrawalFee !== null
                ? `after the ${fmt(best.withdrawalFee)} bank withdrawal fee. `
                : ""}
              {best.rateBasis === "last"
                ? `At the last traded price of ${fmt(best.lastPrice)} per dollar (${best.venueName} doesn't report a spread). Trading fee not included.`
                : `At about ${fmt(best.rate)} per dollar after the spread. Trading fee not included.`}
            </p>
          </>
        ) : (
          <>
            <p className="caption">
              {corridor.flag} {corridor.country}: live rates only
            </p>
            <p className="figure">{quote.bestOverall ? fmt(quote.bestOverall.gross) : "No market"}</p>
            <p className="caption">
              We haven&apos;t yet verified an exchange in {corridor.country} that accepts {quote.token} on Solana, so Landed
              can show rates here but not send yet.
            </p>
          </>
        )}
        <p className="attrib">Data by CoinGecko API · updated {new Date(data.asOf).toLocaleTimeString()}</p>
      </section>

      {peg && !peg.ok ? (
        <p className="notice danger" role="alert">
          {quote.token} is trading at ${peg.onchainUsd.toFixed(4)} on Solana, {formatPct(peg.deviationPct)} away from its usual
          price. Wait before sending.
        </p>
      ) : peg ? (
        <p className="notice ok small">
          {quote.token} holds its dollar peg on Solana right now (${peg.onchainUsd.toFixed(4)}).
        </p>
      ) : null}

      {best?.warnings.filter((w) => !/Spread not reported|depth not reported/i.test(w)).map((w) => (
        <p key={w} className="notice small">
          {w}
        </p>
      ))}

      {hist?.verdict ? (
        <section className="panel" aria-labelledby="goodday">
          <h3 id="goodday">Is today a good day to send?</h3>
          <p style={{ marginTop: ".35rem" }}>{hist.verdict.headline}</p>
          <div className="meter" aria-hidden="true">
            <span style={{ left: `${hist.verdict.percentile}%` }} />
          </div>
          <div className="row small muted" style={{ justifyContent: "space-between" }}>
            <span>Low {fmt(hist.verdict.min)}</span>
            <span>High {fmt(hist.verdict.max)}</span>
          </div>
          <Sparkline prices={hist.prices} label={`${fiat} per dollar over the last ${hist.verdict.days} days`} />
        </section>
      ) : null}

      {showVenues && quote.routes.length ? (
        <section className="panel" aria-labelledby="venues">
          <h3 id="venues">Every exchange we checked in {corridor.country}</h3>
          <p className="small muted" style={{ marginTop: ".25rem" }}>
            Ranked by rate for {quote.amount} {quote.token}. &ldquo;Reachable&rdquo; means we confirmed it accepts {quote.token} on
            Solana.
          </p>
          <ul className="venues" style={{ marginTop: ".5rem" }}>
            {[best, ...others].filter(Boolean).map((r) => (
              <li key={r!.venueId}>
                <span>
                  <strong>{r!.venueName}</strong>
                  <span className={`tag ${r!.reachable ? "reach" : "rate-only"}`}>{r!.reachable ? "Reachable" : "Rate only"}</span>
                </span>
                <span className="amt">{fmt(r!.gross)}</span>
                <span className="meta">
                  {r!.spreadPct === null ? "Last trade" : `Spread ${r!.spreadPct.toFixed(3)}%`} · {formatPct(r!.vsReferencePct)} vs
                  market average
                  {r!.trustScore !== null ? ` · CoinGecko trust score ${r!.trustScore}/10` : ""}
                  {r!.depthUsd !== null ? ` · $${Math.round(r!.depthUsd).toLocaleString()} 2% depth` : ""}
                </span>
              </li>
            ))}
          </ul>
          {quote.spreadAcrossVenues !== null ? (
            <p className="small muted" style={{ marginTop: ".5rem" }}>
              Picking the best exchange instead of the worst is worth {fmt(quote.spreadAcrossVenues)} on this amount.
            </p>
          ) : null}
        </section>
      ) : null}

      <Provenance sources={[...data.sources, hist?.source]} />
    </div>
  );
}
