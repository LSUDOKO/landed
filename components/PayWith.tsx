"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/api-types";
import type { Safety } from "@/lib/domain/swap";
import type { Source } from "@/lib/coingecko/client";
import { PAY_TOKENS } from "@/lib/tokens";

export type SwapQuote = {
  token: { symbol: string; name: string; decimals: number; image: string | null } | null;
  safety: Safety;
  inAmount: string;
  maxIn: string;
  tokensIn: number | null;
  priceUsd: number | null;
  priceSource: string;
  premiumPct: number | null;
  priceImpactPct: number;
  route: string[];
  quote: unknown;
  sources: Source[];
  error?: string;
};

/** Jupiter's quote for paying `units` USDC with `mint`, checked against CoinGecko. Refreshes every 20 s. */
export function useSwapQuote(mint: string | null, units: bigint | null) {
  return useSWR<SwapQuote>(mint && units && units > 0n ? `/api/swap-quote?mint=${mint}&usdc=${units}` : null, fetcher, {
    refreshInterval: 20_000,
    keepPreviousData: true,
    shouldRetryOnError: false,
  });
}

export const OTHER = "other";

export function PayWithPicker({ value, other, onChange, onOther }: { value: string; other: string; onChange: (v: string) => void; onOther: (v: string) => void }) {
  return (
    <div className="stack" style={{ ["--gap" as string]: ".5rem" }}>
      <label htmlFor="paywith">Pay with</label>
      <select id="paywith" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="USDC">USDC (no swap)</option>
        {PAY_TOKENS.map((t) => (
          <option key={t.mint} value={t.mint}>
            {t.symbol}, swapped to USDC by Jupiter
          </option>
        ))}
        <option value={OTHER}>Another token (paste its address)</option>
      </select>
      {value === OTHER ? (
        <input aria-label="Token mint address" placeholder="Token mint address" spellCheck={false} value={other} onChange={(e) => onOther(e.target.value.trim())} />
      ) : null}
    </div>
  );
}

export function SwapPreview({ q, usdc, error }: { q: SwapQuote | undefined; usdc: number; error?: Error }) {
  if (error && !q) return <p className="notice danger small">{error.message}</p>;
  if (!q) return <p className="small muted">Asking Jupiter for a route…</p>;
  const sym = q.token?.symbol ?? "tokens";
  const fmtTok = (raw: string) => (q.token ? (Number(raw) / 10 ** q.token.decimals).toLocaleString(undefined, { maximumSignificantDigits: 6 }) : raw);
  const tone = q.safety.level === "danger" ? "danger" : q.safety.level === "caution" ? "" : "ok";
  return (
    <div className="stack swap-preview" style={{ ["--gap" as string]: ".6rem" }}>
      {q.error ? (
        <p className="notice danger small">{q.error} Try USDC or SOL.</p>
      ) : (
        <>
          <p>
            You pay about <strong>{fmtTok(q.inAmount)} {sym}</strong> for exactly {usdc.toFixed(2)} USDC (at most {fmtTok(q.maxIn)} with 0.5%
            slippage), via {q.route.join(" and ") || "Jupiter"}.
          </p>
          {q.premiumPct !== null && q.priceUsd !== null ? (
            <p className="small muted">
              {q.premiumPct > 0.05
                ? `That's ${q.premiumPct.toFixed(2)}% more than the ${q.priceSource} ($${q.priceUsd.toPrecision(4)} per ${sym}).`
                : `That matches the ${q.priceSource} ($${q.priceUsd.toPrecision(4)} per ${sym}) within ${Math.max(0.05, Math.abs(q.premiumPct)).toFixed(2)}%.`}
              {q.priceImpactPct > 0.01 ? ` Price impact ${(q.priceImpactPct * 100).toFixed(2)}%.` : ""}
            </p>
          ) : null}
        </>
      )}
      <div className={`notice small ${tone}`}>
        <strong>
          {q.safety.level === "ok" ? `No red flags in CoinGecko's checks for ${sym}.` : q.safety.level === "danger" ? `Don't pay with ${sym}.` : `Check ${sym} before you pay with it.`}
        </strong>
        {q.safety.reasons.length || q.safety.notes.length ? (
          <ul>
            {[...q.safety.reasons, ...q.safety.notes].map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
