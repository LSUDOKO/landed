"use client";
import { useMemo, useState } from "react";
import useSWR from "swr";
import { QRCodeSVG } from "qrcode.react";
import { useConnectedWallet } from "@solana/kit-plugin-wallet/react";
import { getWalletClient } from "./wallet/client";
import { WalletPicker } from "./wallet/WalletPicker";
import { QuoteView, useQuote } from "./QuoteView";
import { CurrencySelect } from "./CurrencySelect";
import { RateAlertPanel } from "./RateAlert";
import { OTHER, PayWithPicker, SwapPreview, useSwapQuote } from "./PayWith";
import { solNeededForSwap } from "@/lib/domain/swap";
import { sendPrebuilt } from "@/lib/solana/prebuilt";
import { WSOL } from "@/lib/tokens";
import { Guilloche } from "./Guilloche";
import { getStable, getNetwork, explorerTx } from "@/lib/solana/config";
import { address, isAddress } from "@solana/kit";
import { ata, buildFundLinkInstructions, linkSolLamports, type RentInfo } from "@/lib/solana/claimLink";
import { fetchRent, getRpc } from "@/lib/solana/chain";
import { newLinkSeed, seedToFragment, signerFromSeed } from "@/lib/solana/secret";
import { encodeMemo } from "@/lib/domain/memo";
import { formatFiat, fromBaseUnits, toBaseUnits } from "@/lib/domain/money";
import { claimUrl, saveLink } from "@/lib/links";
import { loadHome } from "@/lib/home";

type Done = { url: string; signature: string; link: string };

export default function SendFlow() {
  const client = getWalletClient();
  const connected = useConnectedWallet(client);
  const [amount, setAmount] = useState(() => new URLSearchParams(window.location.search).get("amount") ?? "25");
  const [fiat, setFiat] = useState(() => (new URLSearchParams(window.location.search).get("fiat") ?? "IDR").toUpperCase());
  const [home] = useState(loadHome);
  const [ackPeg, setAckPeg] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [payWith, setPayWith] = useState("USDC");
  const [otherMint, setOtherMint] = useState("");
  const [phase, setPhase] = useState<string | null>(null);
  const { data: rent } = useSWR<RentInfo>("rent", () => fetchRent(getRpc()), { revalidateOnFocus: false });

  const stable = getStable("USDC")!;
  const units = toBaseUnits(amount, stable.decimals);
  const amountNum = units ? fromBaseUnits(units, stable.decimals) : 0;
  const { data } = useQuote(fiat, amountNum);
  const best = data?.quote.bestReachable ?? null;
  const pegBad = data?.peg ? !data.peg.ok : false;

  const mainnet = getNetwork() === "mainnet";
  const swapMint = payWith === "USDC" ? null : payWith === OTHER ? (isAddress(otherMint) ? otherMint : null) : payWith;
  const { data: sq, error: sqErr } = useSwapQuote(swapMint, units);
  const sym = sq?.token?.symbol ?? "the token";

  const owner = connected ? address(connected.account.address) : null;
  // What the sender holds of the token they pay with (mainnet only: swaps don't run on the test network).
  const { data: swapBal, mutate: refreshSwapBal } = useSWR(owner && swapMint && mainnet ? ["swapbal", owner, swapMint] : null, async () => {
    const rpc = getRpc();
    if (swapMint === WSOL) return BigInt((await rpc.getBalance(owner!, { commitment: "confirmed" }).send()).value);
    const r = await rpc.getTokenAccountsByOwner(owner!, { mint: address(swapMint!) }, { encoding: "jsonParsed", commitment: "confirmed" }).send();
    return r.value.reduce((sum, a) => sum + BigInt(a.account.data.parsed.info.tokenAmount.amount), 0n);
  });
  const { data: bal, mutate: refreshBal } = useSWR(owner ? ["balances", owner, done?.signature] : null, async () => {
    const rpc = getRpc();
    const senderAta = await ata(owner!, stable.mint);
    const [sol, tok] = await Promise.all([
      rpc.getBalance(owner!, { commitment: "confirmed" }).send(),
      rpc.getTokenAccountBalance(senderAta, { commitment: "confirmed" }).send().catch(() => null),
    ]);
    return { sol: BigInt(sol.value), token: tok ? BigInt(tok.value.amount) : 0n };
  });

  const needSol = rent ? linkSolLamports(rent) + rent.tokenAccount + 10_000n : null;
  const problems = useMemo(() => {
    const p: string[] = [];
    if (!units || units <= 0n) p.push("Enter an amount.");
    if (data && !best) p.push(`Landed can't deliver to ${data.corridor.country} yet: no exchange there is verified to accept USDC on Solana.`);
    if (bal && units && bal.token < units && !swapMint) p.push(`Your wallet holds ${fromBaseUnits(bal.token, 6).toFixed(2)} USDC on ${getNetwork()}.`);
    if (bal && needSol && bal.sol < needSol && !swapMint) p.push(`You need about ${(Number(needSol) / 1e9).toFixed(4)} SOL for the link's fees. Most of it comes back to you.`);
    if (pegBad && !ackPeg) p.push("Confirm the price warning above to continue.");
    if (payWith !== "USDC") {
      if (payWith === OTHER && !swapMint) p.push("Paste the token's mint address.");
      if (!mainnet) p.push("Swaps run on mainnet only. On the test network, pay with test USDC.");
      if (sq?.error) p.push(sq.error);
      if (sq?.safety.level === "danger") p.push("CoinGecko's checks flag this token. Pay with something else.");
      if (mainnet && sq && !sq.error && rent && bal && swapBal !== undefined) {
        const maxIn = BigInt(sq.maxIn);
        if (swapMint !== WSOL && swapBal < maxIn) p.push(`Your wallet holds less ${sym} than the swap may take.`);
        // ponytail: fixed 0.00005 SOL allowance for Jupiter's priority fee, which is only known once the swap is built.
        const need = solNeededForSwap({
          maxIn,
          linkSol: linkSolLamports(rent) + rent.tokenAccount,
          tokenAccountRent: rent.tokenAccount,
          priorityFee: 50_000n,
          inputIsSol: swapMint === WSOL,
        });
        if (bal.sol < need) p.push(`You need about ${(Number(need) / 1e9).toFixed(4)} SOL for the swap, the link and fees.`);
      }
    }
    return p;
  }, [units, data, best, bal, needSol, pegBad, ackPeg, payWith, swapMint, mainnet, sq, rent, swapBal, sym]);

  /** Paying with another token: Jupiter swaps it to exactly the USDC needed, then the link is funded as usual. */
  async function send() {
    if (!swapMint) return fund(false);
    if (!connected?.signer || !sq || sq.error) return;
    setBusy(true);
    setErr(null);
    try {
      setPhase("Approve the swap in your wallet (1 of 2)…");
      const r = await fetch("/api/swap-tx", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ quote: sq.quote, user: connected.signer.address }),
      });
      const built = await r.json();
      if (!r.ok) throw new Error(built.error ?? "Jupiter could not build the swap.");
      await sendPrebuilt(getRpc(), connected.signer, built.swapTransaction, built.lastValidBlockHeight);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "The swap did not go through. Nothing was swapped.");
      setBusy(false);
      setPhase(null);
      return;
    }
    await Promise.all([refreshBal(), refreshSwapBal()]);
    setPayWith("USDC");
    setPhase("Swap done. Approve the link in your wallet (2 of 2)…");
    await fund(true);
  }

  async function fund(afterSwap: boolean) {
    if (!connected?.signer || !units || !best || !rent) return;
    setBusy(true);
    setErr(null);
    try {
      const seed = newLinkSeed();
      const link = await signerFromSeed(seed);
      const memo = encodeMemo({ fiat, rate: best.rate, venue: best.venueId, token: "USDC", amount: units, ts: Math.floor(Date.now() / 1000) });
      const ixs = await buildFundLinkInstructions({
        sender: connected.signer,
        link: link.address,
        mint: stable.mint,
        decimals: stable.decimals,
        amount: units,
        memo,
        rent,
      });
      const result = await client.sendTransaction(ixs);
      const signature = String(result.context.signature);
      const secret = seedToFragment(seed);
      saveLink({
        secret,
        link: link.address,
        sender: connected.signer.address,
        amount,
        token: "USDC",
        fiat,
        venue: best.venueName,
        rate: best.rate,
        fundingSignature: signature,
        createdAt: Date.now(),
        network: getNetwork(),
      });
      setDone({ url: claimUrl(secret), signature, link: link.address });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "The wallet did not send the transaction.";
      setErr(afterSwap ? `Your swap went through, so the USDC is in your wallet. Creating the link failed: ${msg} Press Create link to try again.` : msg);
    } finally {
      setBusy(false);
      setPhase(null);
    }
  }

  if (done) return <Share done={done} amount={amount} fiat={fiat} landed={best ? formatFiat(best.net, fiat, data!.corridor.locale) : ""} />;

  return (
    <div className="stack" style={{ ["--gap" as string]: "1.5rem" }}>
      <h1>Send money as a link</h1>
      <div className="field-pair">
        <div>
          <label htmlFor="amt">Amount (USDC)</label>
          <input id="amt" className="amount-input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <CurrencySelect value={fiat} onChange={setFiat} />
      </div>

      <QuoteView fiat={fiat} amount={amountNum} home={home} showVenues={false} />

      {pegBad ? (
        <label className="row small" style={{ fontWeight: 500 }}>
          <input type="checkbox" style={{ width: "auto" }} checked={ackPeg} onChange={(e) => setAckPeg(e.target.checked)} />I understand
          USDC is off its usual price and want to send anyway.
        </label>
      ) : null}

      <section className="panel stack" aria-labelledby="pay">
        <h2 id="pay">Pay from your wallet</h2>
        <PayWithPicker value={payWith} other={otherMint} onChange={setPayWith} onOther={setOtherMint} />
        {swapMint ? (
          <>
            <SwapPreview q={sq} usdc={amountNum} error={sqErr} />
            {!mainnet ? (
              <p className="notice small">
                This is live mainnet data from Jupiter and CoinGecko. Swaps run on mainnet only, so on the test network pay with test USDC.
              </p>
            ) : null}
          </>
        ) : null}
        <WalletPicker client={client} />
        {connected && bal ? (
          <p className="small muted">
            Balance: {fromBaseUnits(bal.token, 6).toFixed(2)} USDC and {(Number(bal.sol) / 1e9).toFixed(4)} SOL on{" "}
            {getNetwork() === "devnet" ? "the test network" : "Solana"}.
            {getNetwork() === "devnet" ? (
              <>
                {" "}
                Need test USDC? Get it free at{" "}
                <a href="https://faucet.circle.com" target="_blank" rel="noreferrer">
                  faucet.circle.com
                </a>{" "}
                (choose Solana Devnet).
              </>
            ) : null}
          </p>
        ) : null}
        {connected && rent ? (
          <p className="small muted">
            The link also holds {(Number(linkSolLamports(rent) + rent.tokenAccount) / 1e9).toFixed(4)} SOL so the recipient pays no fees.
            Whatever isn&apos;t used comes back to you when the link is claimed or cancelled.
          </p>
        ) : null}
        {connected ? (
          <>
            {problems.map((p) => (
              <p key={p} className="notice small">
                {p}
              </p>
            ))}
            <button className="btn wide" disabled={busy || problems.length > 0 || !rent} onClick={send}>
              {busy ? (phase ?? "Waiting for your wallet…") : swapMint ? `Swap ${sym} and create link for ${amount} USDC` : `Create link for ${amount} USDC`}
            </button>
          </>
        ) : null}
        {err ? (
          <p className="notice danger" role="alert">
            {err}
          </p>
        ) : null}
      </section>
      {best && data ? <RateAlertPanel fiat={fiat} locale={data.corridor.locale} bestRate={best.rate} venue={best.venueName} /> : null}
    </div>
  );
}

function Share({ done, amount, fiat, landed }: { done: Done; amount: string; fiat: string; landed: string }) {
  const [copied, setCopied] = useState(false);
  const text = `I sent you ${amount} USDC (about ${landed}). Open this link to claim it to your Indodax account: ${done.url}`;
  return (
    <div className="stack" style={{ ["--gap" as string]: "1.25rem" }}>
      <section className="note-panel">
        <Guilloche />
        <p className="caption">Link created</p>
        <p className="figure">{landed || `${amount} USDC`}</p>
        <p className="caption">
          is waiting in the link. Anyone with the link can claim it, so send it only to the person it&apos;s for.
        </p>
      </section>
      <div className="panel stack">
        <div style={{ background: "#fff", padding: "1rem", borderRadius: 12, width: "fit-content" }}>
          <QRCodeSVG value={done.url} size={180} aria-label="QR code of the claim link" />
        </div>
        <div className="row">
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
            Share on WhatsApp
          </a>
          <a className="btn secondary" href={`https://t.me/share/url?url=${encodeURIComponent(done.url)}&text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
            Telegram
          </a>
          <button
            className="btn secondary"
            onClick={async () => {
              await navigator.clipboard.writeText(done.url);
              setCopied(true);
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
        <p className="small muted">
          <a href={explorerTx(done.signature)} target="_blank" rel="noreferrer">
            See the transaction
          </a>{" "}
          · <a href={`/r/${done.signature}?link=${done.link}&fiat=${fiat}`}>Receipt</a> · The link is saved in{" "}
          <a href="/history">My links</a> on this device, where you can cancel it until it&apos;s claimed.
        </p>
      </div>
    </div>
  );
}
