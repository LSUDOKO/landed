"use client";
import { useState } from "react";
import useSWR from "swr";
import { isAddress, type KeyPairSigner } from "@solana/kit";
import { Guilloche } from "./Guilloche";
import { Provenance } from "./Provenance";
import { useQuote } from "./QuoteView";
import { Ago, LiveNumber } from "./Live";
import { fragmentToSeed, parseClaimHash, signerFromSeed } from "@/lib/solana/secret";
import { fetchRent, getRpc, readLink, resolveDestination, sendSigned, type LinkState } from "@/lib/solana/chain";
import { buildSweepInstructions, type Destination } from "@/lib/solana/claimLink";
import { explorerTx, getNetwork, getStable } from "@/lib/solana/config";
import { formatFiat, fromBaseUnits } from "@/lib/domain/money";
import { getCorridor } from "@/lib/corridors";
import { CLAIM_TEXT, loadLang, saveLang, type ClaimText, type Lang } from "@/lib/claimText";

export default function ClaimFlow() {
  // Client-only component: the secret is read from the #fragment, which browsers never send to a server.
  const [raw] = useState(() => parseClaimHash(window.location.hash));
  const { data: signer, error } = useSWR(raw ? ["secret", raw] : null, () => signerFromSeed(fragmentToSeed(raw!)), {
    revalidateOnFocus: false,
  });

  const [lang, setLang] = useState<Lang>(loadLang);
  const t = CLAIM_TEXT[lang];
  const pick = (l: Lang) => {
    saveLang(l);
    setLang(l);
  };
  return (
    <div className="stack" lang={lang}>
      <div className="lang" role="group" aria-label="Language / Bahasa">
        <button className={lang === "en" ? "on" : undefined} aria-pressed={lang === "en"} onClick={() => pick("en")}>
          English
        </button>
        <button className={lang === "id" ? "on" : undefined} aria-pressed={lang === "id"} onClick={() => pick("id")}>
          Bahasa Indonesia
        </button>
      </div>
      {!raw ? (
        <p className="notice danger">{t.needsLink}</p>
      ) : error ? (
        <p className="notice danger">{t.damaged}</p>
      ) : !signer ? (
        <p className="muted">{t.opening}</p>
      ) : (
        <Claim signer={signer} t={t} />
      )}
    </div>
  );
}

function Claim({ signer, t }: { signer: KeyPairSigner; t: ClaimText }) {
  const stable = getStable("USDC")!;
  const { data: state, error, mutate } = useSWR<LinkState>(["link", signer.address], () => readLink(getRpc(), signer.address, stable.mint), {
    refreshInterval: 20_000,
  });

  const memo = state?.funding?.memo ?? null;
  const fiat = memo?.fiat ?? "IDR";
  const corridor = getCorridor(fiat);
  const amount = state ? fromBaseUnits(state.tokenAmount, stable.decimals) : 0;
  const { data: q } = useQuote(fiat, amount, "USDC", undefined, 15_000);
  const route = q?.quote.routes.find((r) => r.venueId === memo?.venue) ?? q?.quote.bestReachable ?? null;

  const [dest, setDest] = useState("");
  const [resolved, setResolved] = useState<Destination | null>(null);
  const [networkOk, setNetworkOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [claimedSig, setClaimedSig] = useState<string | null>(null);

  if (error) return <p className="notice danger">{t.noNetwork}</p>;
  if (!state) return <div className="note-panel"><Guilloche /><div className="skeleton" style={{ height: "4rem", opacity: 0.3 }} /></div>;

  const fmt = (v: number) => formatFiat(v, fiat, corridor?.locale);
  const receipt = state.funding ? `/r/${state.funding.signature}?link=${signer.address}&fiat=${fiat}` : null;

  if (claimedSig || (state.tokenAmount === 0n && state.settledBy)) {
    const sig = claimedSig ?? state.settledBy!.signature;
    return (
      <div className="stack">
        <section className="note-panel">
          <Guilloche />
          <p className="caption">{t.claimedCaption}</p>
          <p className="figure">{claimedSig ? t.landed : t.alreadyClaimed}</p>
          <p className="caption">
            {claimedSig ? t.onItsWay(route?.venueName ?? "Indodax") : t.alreadyOut}
          </p>
        </section>
        <p className="small">
          <a href={explorerTx(sig)} target="_blank" rel="noreferrer">
            {t.seeTx}
          </a>
          {receipt ? (
            <>
              {" "}
              · <a href={receipt}>{t.receipt}</a>
            </>
          ) : null}
        </p>
        {claimedSig ? (
          <section className="panel stack">
            <h2>{t.toLocal(corridor?.currencyName ?? fiat)}</h2>
            <ol className="steps">
              <li>{t.sell(route?.venueName ?? "Indodax", fiat)}</li>
              <li>{t.withdraw}</li>
            </ol>
          </section>
        ) : null}
      </div>
    );
  }

  if (state.tokenAmount > 0n && !state.funding) {
    return (
      <p className="notice danger">{t.notOurs}</p>
    );
  }

  if (state.tokenAmount === 0n) {
    return (
      <p className="notice">{t.empty(getNetwork())}</p>
    );
  }

  async function check() {
    setErr(null);
    setResolved(null);
    if (!isAddress(dest.trim())) return setErr(t.badAddress);
    if (dest.trim() === signer.address) return setErr(t.ownAddress);
    try {
      setResolved(await resolveDestination(getRpc(), dest, stable.mint));
    } catch (e) {
      setErr(e instanceof Error ? e.message : t.cantCheck);
    }
  }

  async function claim() {
    if (!resolved || !state?.funding) return;
    setBusy(true);
    setErr(null);
    try {
      const rpc = getRpc();
      const [fresh, rent] = await Promise.all([readLink(rpc, signer.address, stable.mint), fetchRent(rpc)]);
      const ixs = await buildSweepInstructions({
        link: signer,
        destination: resolved,
        refundTo: fresh.funding!.sender,
        mint: stable.mint,
        decimals: stable.decimals,
        amount: fresh.tokenAmount,
        linkLamports: fresh.lamports,
        rent,
      });
      const sig = await sendSigned(rpc, signer, ixs);
      setClaimedSig(sig);
      mutate();
    } catch (e) {
      setErr(e instanceof Error ? e.message : t.claimFailed);
    } finally {
      setBusy(false);
    }
  }

  const devnet = getNetwork() === "devnet";
  return (
    <div className="stack" style={{ ["--gap" as string]: "1.5rem" }}>
      <section className="note-panel" aria-live="polite">
        <Guilloche />
        <p className="caption">{t.sentYou(amount.toFixed(2))}</p>
        <p className="figure">
          {route ? <LiveNumber value={route.withdrawalFee !== null ? route.net : route.gross} format={fmt} /> : `${amount.toFixed(2)} USDC`}
        </p>
        <p className="caption">
          {route ? t.inAt(corridor?.currencyName ?? fiat, route.venueName, route.withdrawalFee !== null) : t.loadingRate}
        </p>
        {route ? (
          <p className="live small">
            <span className="live-dot" aria-hidden="true" />
            {t.live} {route.venueName} {t.lastTraded} <Ago iso={route.lastTradedAt} format={t.ago} />, {t.at} {fmt(route.rate)} {t.perDollar}
            {memo && memo.rate > 0 ? <RateChange now={route.rate} then={memo.rate} t={t} /> : null}
          </p>
        ) : null}
        {memo ? (
          <p className="attrib">
            {t.whenSent(fmt(memo.rate), route?.venueName ?? memo.venue)}
          </p>
        ) : null}
      </section>

      {route?.warnings
        .filter((w) => /minimum/i.test(w))
        .map((w) => (
          <p key={w} className="notice small">
            {w}
            {t.stillClaim}
          </p>
        ))}

      <section className="panel stack" aria-labelledby="claim">
        <h2 id="claim">{t.claimTitle}</h2>
        {devnet ? (
          <p className="notice small">{t.testnet}</p>
        ) : null}
        <ol className="steps">
          <li>{t.step1}</li>
          <li>
            {t.step2a}
            <strong>Solana</strong>
            {t.step2b}
          </li>
          <li>{t.step3}</li>
        </ol>
        <div>
          <label htmlFor="dest">{t.destLabel}</label>
          <input
            id="dest"
            autoComplete="off"
            spellCheck={false}
            value={dest}
            onChange={(e) => {
              setDest(e.target.value);
              setResolved(null);
            }}
            onBlur={() => dest && check()}
            placeholder={t.paste}
          />
        </div>
        {resolved ? (
          <p className="notice ok small">
            {resolved.kind === "tokenAccount" ? t.isTokenAccount : resolved.tokenAccountExists ? t.hasAccount : t.noAccount}
          </p>
        ) : null}
        <label className="row small" style={{ fontWeight: 500 }}>
          <input type="checkbox" style={{ width: "auto" }} checked={networkOk} onChange={(e) => setNetworkOk(e.target.checked)} />
          {t.copied}
        </label>
        <button className="btn wide" disabled={!resolved || !networkOk || busy} onClick={claim}>
          {busy ? t.claiming : t.claim(amount.toFixed(2))}
        </button>
        {!resolved && dest ? (
          <button className="linkish small" onClick={check}>
            {t.check}
          </button>
        ) : null}
        {err ? (
          <p className="notice danger" role="alert">
            {err}
          </p>
        ) : null}
        <p className="small muted">{t.noWallet}</p>
      </section>
      {q ? <Provenance sources={q.sources} /> : null}
    </div>
  );
}

function RateChange({ now, then, t }: { now: number; then: number; t: ClaimText }) {
  const pct = ((now - then) / then) * 100;
  if (Math.abs(pct) < 0.05) return <>{t.same}</>;
  return <>{t.moved(pct > 0, Math.abs(pct).toFixed(1))}</>;
}
