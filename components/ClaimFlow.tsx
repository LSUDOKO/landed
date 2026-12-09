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

export default function ClaimFlow() {
  // Client-only component: the secret is read from the #fragment, which browsers never send to a server.
  const [raw] = useState(() => parseClaimHash(window.location.hash));
  const { data: signer, error } = useSWR(raw ? ["secret", raw] : null, () => signerFromSeed(fragmentToSeed(raw!)), {
    revalidateOnFocus: false,
  });

  if (!raw) return <p className="notice danger">This page needs the full claim link. Ask the sender to share it again.</p>;
  if (error) return <p className="notice danger">{error instanceof Error ? error.message : "This claim link is damaged."}</p>;
  if (!signer) return <p className="muted">Opening your link…</p>;
  return <Claim signer={signer} />;
}

function Claim({ signer }: { signer: KeyPairSigner }) {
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

  if (error) return <p className="notice danger">Couldn&apos;t reach the Solana network. Check your connection and reload.</p>;
  if (!state) return <div className="note-panel"><Guilloche /><div className="skeleton" style={{ height: "4rem", opacity: 0.3 }} /></div>;

  const fmt = (v: number) => formatFiat(v, fiat, corridor?.locale);
  const receipt = state.funding ? `/r/${state.funding.signature}?link=${signer.address}&fiat=${fiat}` : null;

  if (claimedSig || (state.tokenAmount === 0n && state.settledBy)) {
    const sig = claimedSig ?? state.settledBy!.signature;
    return (
      <div className="stack">
        <section className="note-panel">
          <Guilloche />
          <p className="caption">This link has been claimed</p>
          <p className="figure">{claimedSig ? "Landed." : "Already claimed"}</p>
          <p className="caption">
            {claimedSig
              ? "The USDC is on its way to your exchange account. Indodax usually shows Solana deposits within a few minutes."
              : "The money in this link was already sent out, either to the recipient or back to the sender."}
          </p>
        </section>
        <p className="small">
          <a href={explorerTx(sig)} target="_blank" rel="noreferrer">
            See the transaction
          </a>
          {receipt ? (
            <>
              {" "}
              · <a href={receipt}>Receipt</a>
            </>
          ) : null}
        </p>
        {claimedSig ? (
          <section className="panel stack">
            <h2>Turn it into rupiah</h2>
            <ol className="steps">
              <li>In Indodax, open the USDC/IDR market and sell your USDC.</li>
              <li>Withdraw the rupiah to your bank account. Indodax charges Rp10.000 per bank withdrawal; the minimum is Rp100.000.</li>
            </ol>
          </section>
        ) : null}
      </div>
    );
  }

  if (state.tokenAmount > 0n && !state.funding) {
    return (
      <p className="notice danger">
        This link holds money but wasn&apos;t created by Landed, so it can&apos;t be claimed here. Ask the sender how they made it.
      </p>
    );
  }

  if (state.tokenAmount === 0n) {
    return (
      <p className="notice">
        This link is empty. It may not be funded yet, or it was made on a different network than this site ({getNetwork()}). Ask the
        sender to check.
      </p>
    );
  }

  async function check() {
    setErr(null);
    setResolved(null);
    if (!isAddress(dest.trim())) return setErr("That doesn't look like a Solana address. Copy it again from Indodax.");
    if (dest.trim() === signer.address) return setErr("That's the link's own address. Paste your deposit address.");
    try {
      setResolved(await resolveDestination(getRpc(), dest, stable.mint));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't check that address.");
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
      setErr(e instanceof Error ? e.message : "The claim didn't go through. Nothing was sent; try again.");
    } finally {
      setBusy(false);
    }
  }

  const devnet = getNetwork() === "devnet";
  return (
    <div className="stack" style={{ ["--gap" as string]: "1.5rem" }}>
      <section className="note-panel" aria-live="polite">
        <Guilloche />
        <p className="caption">Someone sent you {amount.toFixed(2)} USDC. Today that&apos;s about</p>
        <p className="figure">
          {route ? <LiveNumber value={route.withdrawalFee !== null ? route.net : route.gross} format={fmt} /> : `${amount.toFixed(2)} USDC`}
        </p>
        <p className="caption">
          {route
            ? `in ${corridor?.currencyName ?? fiat} at ${route.venueName}${route.withdrawalFee !== null ? ", after the bank withdrawal fee" : ""}. The rate moves until you sell.`
            : "Loading today's rate…"}
        </p>
        {route ? (
          <p className="live small">
            <span className="live-dot" aria-hidden="true" />
            Live: {route.venueName} last traded <Ago iso={route.lastTradedAt} />, at {fmt(route.rate)} per dollar
            {memo && memo.rate > 0 ? <RateChange now={route.rate} then={memo.rate} /> : null}
          </p>
        ) : null}
        {memo ? (
          <p className="attrib">
            When it was sent: {fmt(memo.rate)} per dollar at {route?.venueName ?? memo.venue}. Data by CoinGecko API.
          </p>
        ) : null}
      </section>

      {route?.warnings
        .filter((w) => /minimum/i.test(w))
        .map((w) => (
          <p key={w} className="notice small">
            {w} You can still claim it and add to it later.
          </p>
        ))}

      <section className="panel stack" aria-labelledby="claim">
        <h2 id="claim">Claim it to your exchange account</h2>
        {devnet ? (
          <p className="notice small">This is the test network. Paste any Solana devnet wallet address; no real money moves.</p>
        ) : null}
        <ol className="steps">
          <li>Open Indodax, go to Wallet, pick USDC and tap Deposit.</li>
          <li>
            Choose the <strong>Solana</strong> network. Other networks will lose the money.
          </li>
          <li>Copy the deposit address and paste it below.</li>
        </ol>
        <div>
          <label htmlFor="dest">Your USDC deposit address (Solana)</label>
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
            placeholder="Paste address"
          />
        </div>
        {resolved ? (
          <p className="notice ok small">
            {resolved.kind === "tokenAccount"
              ? "This is a USDC deposit account. The USDC will go straight into it."
              : resolved.tokenAccountExists
                ? "This wallet already has a USDC account. The USDC will go into it."
                : "This wallet has no USDC account yet. The link pays to create one, so it still costs you nothing."}
          </p>
        ) : null}
        <label className="row small" style={{ fontWeight: 500 }}>
          <input type="checkbox" style={{ width: "auto" }} checked={networkOk} onChange={(e) => setNetworkOk(e.target.checked)} />I copied the
          address from the Solana network option.
        </label>
        <button className="btn wide" disabled={!resolved || !networkOk || busy} onClick={claim}>
          {busy ? "Claiming…" : `Claim ${amount.toFixed(2)} USDC`}
        </button>
        {!resolved && dest ? (
          <button className="linkish small" onClick={check}>
            Check address
          </button>
        ) : null}
        {err ? (
          <p className="notice danger" role="alert">
            {err}
          </p>
        ) : null}
        <p className="small muted">You don&apos;t need a crypto wallet or SOL. The link pays its own network fee.</p>
      </section>
      {q ? <Provenance sources={q.sources} /> : null}
    </div>
  );
}

function RateChange({ now, then }: { now: number; then: number }) {
  const pct = ((now - then) / then) * 100;
  if (Math.abs(pct) < 0.05) return <>, about the same as when it was sent.</>;
  return <>, {pct > 0 ? "up" : "down"} {Math.abs(pct).toFixed(1)}% since it was sent.</>;
}
