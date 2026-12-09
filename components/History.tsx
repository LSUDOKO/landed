"use client";
import { useState } from "react";
import useSWR from "swr";
import { address } from "@solana/kit";
import { loadLinks, claimUrl, type SavedLink } from "@/lib/links";
import { fetchRent, getRpc, readLink, sendSigned, type LinkState } from "@/lib/solana/chain";
import { ata, buildSweepInstructions } from "@/lib/solana/claimLink";
import { fragmentToSeed, signerFromSeed } from "@/lib/solana/secret";
import { explorerTx, getNetwork, getStable } from "@/lib/solana/config";
import { formatFiat } from "@/lib/domain/money";
import { getCorridor } from "@/lib/corridors";

type Status = "waiting" | "settled" | "empty";

function statusOf(s: LinkState | undefined): Status | null {
  if (!s) return null;
  if (s.tokenAmount > 0n) return "waiting";
  return s.settledBy ? "settled" : "empty";
}

export default function History() {
  const [links] = useState<SavedLink[]>(() => loadLinks().filter((l) => l.network === getNetwork()));

  const months = new Map<string, SavedLink[]>();
  for (const l of links) {
    const k = new Date(l.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" });
    months.set(k, [...(months.get(k) ?? []), l]);
  }

  return (
    <div className="stack" style={{ ["--gap" as string]: "1.5rem" }}>
      <h1>My links</h1>
      <p className="lede">Links you created on this device. Cancel one any time before it&apos;s claimed and the money comes back to you.</p>
      {links.length === 0 ? (
        <p className="panel">
          No links yet. <a href="/send">Send your first one</a>.
          <span className="small muted" style={{ display: "block", marginTop: ".5rem" }}>
            Links are kept in this browser. On an iPhone, the Landed app on your home screen and Safari keep separate lists.
          </span>
        </p>
      ) : (
        [...months].map(([month, ls]) => <Month key={month} month={month} links={ls} />)
      )}
    </div>
  );
}

function Month({ month, links }: { month: string; links: SavedLink[] }) {
  const byFiat = new Map<string, { usdc: number; local: number }>();
  for (const l of links) {
    const t = byFiat.get(l.fiat) ?? { usdc: 0, local: 0 };
    t.usdc += Number(l.amount);
    t.local += Number(l.amount) * l.rate;
    byFiat.set(l.fiat, t);
  }
  return (
    <section className="panel stack" aria-label={month}>
      <h2>{month}</h2>
      <p className="small muted">
        Sent{" "}
        {[...byFiat]
          .map(([f, t]) => `${t.usdc.toFixed(2)} USDC, worth ${formatFiat(t.local, f, getCorridor(f)?.locale)} at the rates you were quoted, before exchange fees`)
          .join("; ")}
        .
      </p>
      <ul className="venues">
        {links.map((l) => (
          <Item key={l.link} l={l} />
        ))}
      </ul>
    </section>
  );
}

function Item({ l }: { l: SavedLink }) {
  const stable = getStable(l.token) ?? getStable("USDC")!;
  const { data, mutate } = useSWR(["link", l.link], () => readLink(getRpc(), address(l.link), stable.mint), { refreshInterval: 30_000 });
  // Cancel reads only the link's balances, never its history, so spam sent to a link can't block the refund.
  const { data: bal, mutate: mutateBal } = useSWR(["link-bal", l.link], () => linkBalances(address(l.link), stable.mint), {
    refreshInterval: 30_000,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const status = bal && bal.tokenAmount > 0n ? "waiting" : statusOf(data);
  const fmt = (v: number) => formatFiat(v, l.fiat, getCorridor(l.fiat)?.locale);

  async function cancel() {
    if (!bal || bal.tokenAmount === 0n) return;
    if (!window.confirm(`Cancel this link and return ${l.amount} USDC to your wallet? The recipient won't be able to claim it.`)) return;
    setBusy(true);
    setErr(null);
    try {
      const rpc = getRpc();
      const signer = await signerFromSeed(fragmentToSeed(l.secret));
      const rent = await fetchRent(rpc);
      const sender = address(l.sender);
      const senderAta = await rpc.getTokenAccountsByOwner(sender, { mint: stable.mint }, { encoding: "base64" }).send();
      const ixs = await buildSweepInstructions({
        link: signer,
        destination: { kind: "owner", owner: sender, tokenAccountExists: senderAta.value.length > 0 },
        refundTo: sender,
        mint: stable.mint,
        decimals: stable.decimals,
        amount: bal.tokenAmount,
        linkLamports: bal.lamports,
        rent,
      });
      await sendSigned(rpc, signer, ixs);
      mutate();
      mutateBal();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Cancel failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li>
      <span>
        <strong>{l.amount} USDC</strong>{" "}
        <span className={`tag ${status === "waiting" ? "rate-only" : "reach"}`}>
          {status === null ? "Checking…" : status === "waiting" ? "Not claimed yet" : status === "settled" ? "Claimed or cancelled" : "Empty"}
        </span>
      </span>
      <span className="amt">{fmt(Number(l.amount) * l.rate)}</span>
      <span className="meta">
        {new Date(l.createdAt).toLocaleString()} · quoted at {l.venue} ·{" "}
        <a href={`/r/${l.fundingSignature}?link=${l.link}&fiat=${l.fiat}`}>Receipt</a>
        {status === "waiting" ? (
          <>
            {" "}
            ·{" "}
            <button className="linkish" onClick={() => navigator.clipboard.writeText(claimUrl(l.secret))}>
              Copy link
            </button>{" "}
            ·{" "}
            <button className="linkish" disabled={busy} onClick={cancel}>
              {busy ? "Cancelling…" : "Cancel and refund"}
            </button>
          </>
        ) : data?.settledBy ? (
          <>
            {" "}
            · <a href={explorerTx(data.settledBy.signature)} target="_blank" rel="noreferrer">Transaction</a>
          </>
        ) : null}
        {err ? <span className="notice danger small" style={{ display: "block", marginTop: ".5rem" }}>{err}</span> : null}
      </span>
    </li>
  );
}

async function linkBalances(link: ReturnType<typeof address>, mint: ReturnType<typeof address>) {
  const rpc = getRpc();
  const [lam, tok] = await Promise.all([
    rpc.getBalance(link, { commitment: "confirmed" }).send(),
    rpc.getTokenAccountBalance(await ata(link, mint), { commitment: "confirmed" }).send().catch(() => null),
  ]);
  return { lamports: BigInt(lam.value), tokenAmount: tok ? BigInt(tok.value.amount) : 0n };
}
