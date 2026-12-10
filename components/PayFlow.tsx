"use client";
import { useState } from "react";
import useSWR from "swr";
import { address, isAddress } from "@solana/kit";
import { useConnectedWallet } from "@solana/kit-plugin-wallet/react";
import { getWalletClient } from "./wallet/client";
import { WalletPicker } from "./wallet/WalletPicker";
import { Guilloche } from "./Guilloche";
import { useQuote } from "./QuoteView";
import { Rows, Step } from "./Step";
import { getCorridor } from "@/lib/corridors";
import { encodeMemo } from "@/lib/domain/memo";
import { formatFiat, fromBaseUnits, toBaseUnits } from "@/lib/domain/money";
import { ata } from "@/lib/solana/claimLink";
import { fetchRent, getRpc, resolveDestination } from "@/lib/solana/chain";
import { explorerTx, getNetwork, getStable } from "@/lib/solana/config";
import { buildPayInstructions } from "@/lib/solana/pay";

/** Someone asked for money with a request link. The payer checks it, connects a wallet and pays in one transaction. */
export default function PayFlow() {
  const client = getWalletClient();
  const connected = useConnectedWallet(client);
  const [params] = useState(() => new URLSearchParams(window.location.search));
  const to = params.get("to") ?? "";
  const fiat = (params.get("fiat") ?? "IDR").toUpperCase();
  // A name comes from the link, so it is a label to show and nothing more.
  const name = (params.get("n") ?? "").replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, 24);
  const fixed = params.get("usdc");
  const [amount, setAmount] = useState(fixed ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sig, setSig] = useState<string | null>(null);

  const stable = getStable("USDC")!;
  const corridor = getCorridor(fiat);
  const units = toBaseUnits(amount, stable.decimals);
  const amountNum = units ? fromBaseUnits(units, stable.decimals) : 0;
  const { data } = useQuote(fiat, corridor ? amountNum : 0);
  const route = data?.quote.bestReachable ?? data?.quote.bestOverall ?? null;
  const fmt = (v: number) => formatFiat(v, fiat, corridor?.locale);
  const who = name || "They";

  const valid = isAddress(to) && !!corridor;
  const { data: destination, error: destErr } = useSWR(valid ? ["dest", to] : null, () => resolveDestination(getRpc(), to, stable.mint), { revalidateOnFocus: false, shouldRetryOnError: false });
  const { data: rent } = useSWR("rent", () => fetchRent(getRpc()), { revalidateOnFocus: false });
  const owner = connected ? address(connected.account.address) : null;
  const { data: bal } = useSWR(owner ? ["balances", owner, sig] : null, async () => {
    const rpc = getRpc();
    const [sol, tok] = await Promise.all([
      rpc.getBalance(owner!, { commitment: "confirmed" }).send(),
      rpc.getTokenAccountBalance(await ata(owner!, stable.mint), { commitment: "confirmed" }).send().catch(() => null),
    ]);
    return { sol: BigInt(sol.value), token: tok ? BigInt(tok.value.amount) : 0n };
  });

  const createsAccount = destination?.kind === "owner" && !destination.tokenAccountExists;
  const needSol = rent ? 10_000n + (createsAccount ? rent.tokenAccount : 0n) : null;
  // Cheap to work out, and the React compiler memoizes it: no manual useMemo.
  const problems = (() => {
    const p: string[] = [];
    if (!units || units <= 0n) p.push("Enter an amount.");
    if (bal && units && bal.token < units) p.push(`Your wallet holds ${fromBaseUnits(bal.token, 6).toFixed(2)} USDC on ${getNetwork() === "devnet" ? "the test network" : "Solana"}.`);
    if (bal && needSol && bal.sol < needSol) p.push(`You need about ${(Number(needSol) / 1e9).toFixed(4)} SOL for the network fee.`);
    if (owner && owner === to) p.push("This request pays your own wallet. Connect the wallet you are paying from.");
    return p;
  })();

  async function pay() {
    if (!connected?.signer || !units || !destination) return;
    setBusy(true);
    setErr(null);
    try {
      const memo = route ? encodeMemo({ fiat, rate: route.rate, venue: route.venueId, token: "USDC", amount: units, ts: Math.floor(Date.now() / 1000) }) : undefined;
      const ixs = await buildPayInstructions({ payer: connected.signer, destination, mint: stable.mint, decimals: stable.decimals, amount: units, memo });
      const result = await client.sendTransaction(ixs);
      setSig(String(result.context.signature));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "The wallet did not send the payment. Nothing was sent.");
    } finally {
      setBusy(false);
    }
  }

  if (!valid) {
    return (
      <div className="stack">
        <h1>Pay a request</h1>
        <p className="notice danger">This request link is incomplete. Ask the person who sent it to share it again.</p>
      </div>
    );
  }

  if (sig) {
    return (
      <div className="stack" style={{ ["--gap" as string]: "1.25rem" }}>
        <h1>Sent.</h1>
        <section className="note-panel">
          <Guilloche />
          <p className="caption">{who === "They" ? "They" : who} received</p>
          <p className="figure">{amountNum.toFixed(2)} USDC</p>
          <p className="caption">{route ? `About ${fmt(route.net)} at ${route.venueName} at today's rate. It is in their account now: there is nothing to claim.` : "It is in their account now: there is nothing to claim."}</p>
        </section>
        <p className="small muted">
          <a href={explorerTx(sig)} target="_blank" rel="noreferrer">
            See the transaction
          </a>{" "}
          · <a href={`/r/${sig}?fiat=${fiat}`}>Receipt</a>
        </p>
      </div>
    );
  }

  return (
    <div className="stack" style={{ ["--gap" as string]: "1.5rem" }}>
      <header>
        <h1>{name ? `${name} asked for money` : "Pay a request"}</h1>
        <p className="lede">This pays straight to their deposit address in one transaction. Check the address with them if you are not sure who sent this.</p>
      </header>
      <div className="flow-grid">
        <div className="flow-main stack">
          <Step n={1} id="pay-check" title="Check the request">
            {fixed ? null : (
              <div>
                <label htmlFor="pay-amt">Amount (USDC)</label>
                <input id="pay-amt" className="amount-input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
            )}
            <Rows
              rows={[
                ["Amount", `${amountNum.toFixed(2)} USDC`],
                ["Pays to", <span key="a" className="addr">{to}</span>],
                ["Network", getNetwork() === "devnet" ? "Solana test network (no real money)" : "Solana"],
              ]}
            />
            {destErr ? <p className="notice danger small">{(destErr as Error).message}</p> : null}
            {createsAccount ? <p className="notice small">This wallet has never held USDC, so your payment also creates its USDC account. That adds about {rent ? (Number(rent.tokenAccount) / 1e9).toFixed(4) : "0.002"} SOL to your fee.</p> : null}
            <p className="notice small">A payment cannot be undone. Only pay requests from people you know.</p>
          </Step>
          <Step n={2} id="pay-wallet" title="Pay from your wallet">
            <WalletPicker client={client} />
            {connected && bal ? (
              <p className="small muted">
                Balance: {fromBaseUnits(bal.token, 6).toFixed(2)} USDC and {(Number(bal.sol) / 1e9).toFixed(4)} SOL.
              </p>
            ) : null}
            {connected ? (
              <>
                {problems.map((p) => (
                  <p key={p} className="notice small">
                    {p}
                  </p>
                ))}
                <button className="btn wide" disabled={busy || problems.length > 0 || !destination} onClick={pay}>
                  {busy ? "Waiting for your wallet…" : `Pay ${amountNum.toFixed(2)} USDC`}
                </button>
              </>
            ) : null}
            {err ? (
              <p className="notice danger" role="alert">
                {err}
              </p>
            ) : null}
          </Step>
        </div>
        <aside className="flow-side stack" aria-label="What they get">
          <section className="note-panel" aria-live="polite">
            <Guilloche />
            <p className="caption">{who} will get about</p>
            <p className="figure">{route && amountNum ? fmt(route.net) : "—"}</p>
            <p className="caption">{route ? `for ${amountNum.toFixed(2)} USDC at ${route.venueName}, at ${fmt(route.rate)} per dollar${route.withdrawalFee ? `, after the ${fmt(route.withdrawalFee)} bank withdrawal fee` : ""}. The rate moves until they sell.` : "Reading today's rate…"}</p>
            <p className="attrib">Data by CoinGecko API{data ? ` · updated ${new Date(data.asOf).toLocaleTimeString()}` : ""}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
