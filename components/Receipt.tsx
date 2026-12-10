"use client";
import { useState } from "react";
import useSWR from "swr";
import { address, isSignature, signature as toSignature } from "@solana/kit";
import { Guilloche } from "./Guilloche";
import { Provenance } from "./Provenance";
import { getRpc, readLink } from "@/lib/solana/chain";
import { parseMemo, type MemoQuote } from "@/lib/domain/memo";
import { explorerTx, getStable } from "@/lib/solana/config";
import { formatFiat, formatPct, fromBaseUnits } from "@/lib/domain/money";
import { getCorridor } from "@/lib/corridors";
import { fetcher, type QuoteResponse } from "@/lib/api-types";
import type { Source } from "@/lib/coingecko/client";

type RateAt = { rate: number | null; at?: string; source?: Source };

export default function Receipt({ sig }: { sig: string }) {
  const [link] = useState(() => new URLSearchParams(window.location.search).get("link"));

  const { data: tx, error } = useSWR(["tx", sig], async () => {
    // Checked here so a mistyped link gets a sentence, not the wallet library's error code.
    if (!isSignature(sig)) throw new Error("This link doesn't point to a Solana transaction. Check that the whole link was copied.");
    const r = await getRpc().getTransaction(toSignature(sig), { maxSupportedTransactionVersion: 1, encoding: "json", commitment: "confirmed" }).send();
    if (!r) throw new Error("Transaction not found on this network.");
    const memoLine = r.meta?.logMessages?.find((m) => m.includes("landed:1")) ?? null;
    return { memo: memoLine ? parseMemo(memoLine) : null, blockTime: r.blockTime === null ? null : Number(r.blockTime), ok: r.meta?.err === null };
  });
  const memo: MemoQuote | null = tx?.memo ?? null;
  const stable = getStable(memo?.token ?? "USDC") ?? getStable("USDC")!;
  const { data: state } = useSWR(link ? ["link", link] : null, () => readLink(getRpc(), address(link!), stable.mint));
  const fiat = memo?.fiat ?? "IDR";
  const sentAt = memo?.ts ?? tx?.blockTime ?? null;
  const claimedAt = state?.settledBy?.blockTime ?? null;
  const { data: refAtSend } = useSWR<RateAt>(sentAt ? `/api/rate-at?fiat=${fiat}&ts=${sentAt}` : null, fetcher);
  const { data: refAtClaim } = useSWR<RateAt>(claimedAt ? `/api/rate-at?fiat=${fiat}&ts=${claimedAt}` : null, fetcher);
  const amount = memo ? fromBaseUnits(memo.amount, stable.decimals) : 0;
  const { data: now } = useSWR<QuoteResponse>(memo ? `/api/quote?fiat=${fiat}&amount=${amount}` : null, fetcher);

  if (error) return <p className="notice danger">{error.message}</p>;
  if (!tx) return <p className="muted">Reading the transaction from Solana…</p>;
  if (!memo) return <p className="notice">This transaction isn&apos;t a Landed link.</p>;

  const loc = getCorridor(fiat)?.locale;
  const fmt = (v: number) => formatFiat(v, fiat, loc);
  const nowRoute = now?.quote.routes.find((r) => r.venueId === memo.venue) ?? null;

  return (
    <div className="stack" style={{ ["--gap" as string]: "1.25rem" }}>
      <h1>Receipt</h1>
      <section className="note-panel">
        <Guilloche />
        <p className="caption">
          {amount.toFixed(2)} {memo.token} sent {new Date(memo.ts * 1000).toLocaleString()}, quoted at
        </p>
        <p className="figure">{fmt(amount * memo.rate)}</p>
        <p className="caption">
          {fmt(memo.rate)} per dollar at {nowRoute?.venueName ?? memo.venue}, before the exchange&apos;s fees. This quote is written into the transaction itself, so it
          can&apos;t be changed later.
        </p>
      </section>
      <section className="panel">
        <h2>How the rate moved</h2>
        <ul className="venues" style={{ marginTop: ".5rem" }}>
          <Line label="Quoted to the sender" value={fmt(memo.rate)} />
          <Line label="Market average when sent" value={refAtSend?.rate ? fmt(refAtSend.rate) : "…"} />
          {claimedAt ? (
            <Line
              label={`Market average when claimed (${new Date(claimedAt * 1000).toLocaleString()})`}
              value={refAtClaim?.rate ? fmt(refAtClaim.rate) : "…"}
            />
          ) : (
            <Line label="Status" value={state ? (state.tokenAmount > 0n ? "Not claimed yet" : "Settled") : link ? "…" : "Unknown"} />
          )}
          {nowRoute ? (
            <Line label={`${nowRoute.venueName} right now`} value={`${fmt(nowRoute.rate)} (${formatPct((nowRoute.rate / memo.rate - 1) * 100)})`} />
          ) : null}
        </ul>
        <p className="small muted" style={{ marginTop: ".75rem" }}>
          <a href={explorerTx(sig)} target="_blank" rel="noreferrer">
            Funding transaction
          </a>
          {state?.settledBy ? (
            <>
              {" "}
              ·{" "}
              <a href={explorerTx(state.settledBy.signature)} target="_blank" rel="noreferrer">
                Claim transaction
              </a>
            </>
          ) : null}
        </p>
      </section>
      <Provenance sources={[refAtSend?.source, refAtClaim?.source, ...(now?.sources ?? [])]} />
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <li>
      <span>{label}</span>
      <span className="amt">{value}</span>
    </li>
  );
}
