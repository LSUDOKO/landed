"use client";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { isAddress } from "@solana/kit";
import useSWR from "swr";
import { CurrencySelect } from "./CurrencySelect";
import { Guilloche } from "./Guilloche";
import { useQuote } from "./QuoteView";
import { Rows, Segmented, Step } from "./Step";
import { getCorridor } from "@/lib/corridors";
import { usdcForTarget } from "@/lib/domain/quote";
import { formatFiat, toBaseUnits } from "@/lib/domain/money";
import { getRpc, resolveDestination } from "@/lib/solana/chain";
import { ata } from "@/lib/solana/claimLink";
import { getNetwork, getStable } from "@/lib/solana/config";

/**
 * The other direction: the person at home asks. They say what they need in their own money, paste their exchange
 * deposit address once, and get a link. Whoever opens it pays in one transaction, straight to that address.
 */
export default function RequestFlow() {
  const [fiat, setFiat] = useState("IDR");
  const [mode, setMode] = useState<"local" | "usdc">("local");
  const [value, setValue] = useState("");
  const [dest, setDest] = useState("");
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  const corridor = getCorridor(fiat);
  const stable = getStable("USDC")!;

  // One live quote is enough to turn local money into dollars: the rate does not depend on the amount.
  const { data } = useQuote(fiat, 25);
  const route = data?.quote.bestReachable ?? data?.quote.bestOverall ?? null;
  // Local amounts are whole units; people type them with dots or spaces as thousands separators ("500.000").
  const typed = Number(value.replace(/\D/g, ""));
  const usdc = mode === "usdc" ? (toBaseUnits(value, 6) ? Number(value.replace(",", ".")) : null) : route ? usdcForTarget(typed, route) : null;
  const local = usdc && route ? usdc * route.rate - (route.withdrawalFee ?? 0) : null;
  const fmt = (v: number) => formatFiat(v, fiat, corridor?.locale);

  const addr = dest.trim();
  const { data: resolved, error: destErr, isLoading: checking } = useSWR(isAddress(addr) ? ["dest", addr] : null, () => resolveDestination(getRpc(), addr, stable.mint), { revalidateOnFocus: false, shouldRetryOnError: false });
  const addrProblem = addr && !isAddress(addr) ? "That doesn't look like a Solana address. Copy it again from your exchange's deposit page." : destErr ? (destErr as Error).message : null;

  // Watch the deposit address while this page is open, so the person asking sees the money arrive.
  const [seen, setSeen] = useState<{ addr: string; first: bigint } | null>(null);
  const { data: balance } = useSWR(
    resolved && !addrProblem ? ["destbal", addr] : null,
    async () => {
      const account = resolved!.kind === "tokenAccount" ? resolved!.tokenAccount : await ata(resolved!.owner, stable.mint);
      const r = await getRpc().getTokenAccountBalance(account, { commitment: "confirmed" }).send().catch(() => null);
      return r ? BigInt(r.value.amount) : 0n;
    },
    { refreshInterval: 8_000, onSuccess: (v) => setSeen((s) => (s?.addr === addr ? s : { addr, first: v })) },
  );
  const arrived = seen?.addr === addr && balance !== undefined && balance > seen.first ? Number(balance - seen.first) / 1e6 : 0;

  const ready = !!usdc && usdc >= 0.01 && usdc <= 100_000 && !!resolved && !addrProblem;
  const query = `to=${addr}&usdc=${usdc?.toFixed(2)}&fiat=${fiat}${name.trim() ? `&n=${encodeURIComponent(name.trim())}` : ""}`;
  const origin = window.location.origin;
  const payUrl = `${origin}/pay?${query}`;
  const blinkUrl = `https://dial.to/?action=${encodeURIComponent(`solana-action:${origin}/api/actions/pay?${query}`)}${getNetwork() === "devnet" ? "&cluster=devnet" : ""}`;
  const text = usdc ? `Could you send me ${usdc.toFixed(2)} USDC${local ? ` (about ${fmt(local)} for me today)` : ""}? You can pay here: ${payUrl}` : "";

  return (
    <div className="stack" style={{ ["--gap" as string]: "1.5rem" }}>
      <header>
        <h1>Ask for money</h1>
        <p className="lede">Say what you need in your own money. Landed works out the dollars and gives you a link to send. Whoever opens it pays you in one step.</p>
      </header>
      <div className="flow-grid">
        <div className="flow-main stack">
          <Step n={1} id="rq-amount" title="How much do you need?">
            <Segmented name="Amount in" value={mode} onChange={(m) => { setMode(m); setValue(""); }} options={[{ value: "local", label: `In ${corridor?.currencyName ?? fiat}` }, { value: "usdc", label: "In dollars (USDC)" }]} />
            <div className="field-pair">
              <div>
                <label htmlFor="rq-value">{mode === "local" ? `Amount you need (${fiat})` : "Amount (USDC)"}</label>
                <input id="rq-value" className="amount-input" inputMode="decimal" placeholder={mode === "local" ? "500000" : "25"} value={value} onChange={(e) => setValue(e.target.value)} />
              </div>
              <CurrencySelect value={fiat} onChange={(f) => { setFiat(f); setValue(""); }} />
            </div>
          </Step>
          <Step n={2} id="rq-dest" title="Where should it arrive?" hint="Your exchange's USDC deposit address, on the Solana network.">
            <div>
              <label htmlFor="rq-dest-in">Your USDC deposit address (Solana)</label>
              <input id="rq-dest-in" className="addr" autoComplete="off" spellCheck={false} value={dest} onChange={(e) => setDest(e.target.value)} />
            </div>
            {addrProblem ? <p className="notice danger small">{addrProblem}</p> : null}
            {checking ? <p className="small muted">Checking the address on Solana…</p> : null}
            {resolved && !addrProblem ? (
              <p className="notice ok small">
                {resolved.kind === "tokenAccount"
                  ? "This is a USDC deposit account. Payments go straight into it."
                  : resolved.tokenAccountExists
                    ? "This wallet already holds USDC. Payments go straight into it."
                    : "This wallet has no USDC account yet. The first person who pays creates it (it costs them about a third of a cent)."}
              </p>
            ) : null}
            <div>
              <label htmlFor="rq-name">Your name, as they know you (optional)</label>
              <input id="rq-name" maxLength={24} placeholder="Mum" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          </Step>
          <Step n={3} id="rq-share" title="Send the request">
            {ready ? (
              <>
                <div className="share-grid">
                  <div className="qr">
                    <QRCodeSVG value={payUrl} size={168} aria-label="QR code of the payment request" />
                  </div>
                  <div className="stack" style={{ ["--gap" as string]: ".6rem" }}>
                    <a className="btn wide" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
                      Share on WhatsApp
                    </a>
                    <a className="btn secondary wide" href={`https://t.me/share/url?url=${encodeURIComponent(payUrl)}&text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
                      Telegram
                    </a>
                    <button className="btn secondary wide" onClick={async () => { await navigator.clipboard.writeText(payUrl); setCopied(true); }}>
                      {copied ? "Copied" : "Copy link"}
                    </button>
                  </div>
                </div>
                {arrived > 0 ? (
                  <p className="notice ok" role="status">
                    <strong>{arrived.toFixed(2)} USDC arrived</strong> at your address while this page was open{local && route ? `: about ${fmt(arrived * route.rate)} at today's rate` : ""}.
                  </p>
                ) : (
                  <p className="small muted" role="status">
                    <span className="live-dot" aria-hidden="true" />
                    Watching your address. Keep this page open and it will say when the money arrives.
                  </p>
                )}
                <p className="small muted">
                  The link holds no money and no secret: it only says where to pay and how much. It can also be opened as a{" "}
                  <a href={blinkUrl} target="_blank" rel="noreferrer">
                    Solana Blink
                  </a>
                  , so it can be paid from inside a wallet or a post.
                </p>
              </>
            ) : (
              <p className="small muted">Fill in the amount and your deposit address, and your request link appears here.</p>
            )}
          </Step>
        </div>
        <aside className="flow-side stack" aria-label="Your request">
          <section className="note-panel" aria-live="polite">
            <Guilloche />
            <p className="caption">You are asking for</p>
            <p className="figure">{usdc ? `${usdc.toFixed(2)} USDC` : "—"}</p>
            <p className="caption">
              {usdc && local && route
                ? `That is about ${fmt(local)} at ${route.venueName} today${route.withdrawalFee ? `, after the ${fmt(route.withdrawalFee)} bank withdrawal fee` : ""}. The rate moves until you sell.`
                : route
                  ? `One dollar is about ${fmt(route.rate)} at ${route.venueName} right now.`
                  : "Reading today's rate…"}
            </p>
            <p className="attrib">Data by CoinGecko API{data ? ` · updated ${new Date(data.asOf).toLocaleTimeString()}` : ""}</p>
          </section>
          {route && usdc ? (
            <section className="panel">
              <h2>How it adds up</h2>
              <Rows
                rows={[
                  ["They send", `${usdc.toFixed(2)} USDC`],
                  [`Rate at ${route.venueName}`, `${fmt(route.rate)} per dollar`],
                  ["Bank withdrawal fee", route.withdrawalFee ? `− ${fmt(route.withdrawalFee)}` : "not included"],
                  ["You get about", local ? fmt(local) : "—", "total"],
                ]}
              />
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
