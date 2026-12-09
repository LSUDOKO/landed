"use client";
import Link from "next/link";
import { useDeferredValue, useEffect, useState } from "react";
import { QuoteView } from "./QuoteView";
import { CurrencySelect } from "./CurrencySelect";
import { HomeCurrencySelect } from "./HomeCurrencySelect";
import { loadHome } from "@/lib/home";

export function HomeQuote() {
  const [amount, setAmount] = useState("25");
  const [fiat, setFiat] = useState("IDR");
  const [home, setHome] = useState("USD");
  // localStorage is browser-only; read it after hydration so server and client markup match.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setHome(loadHome()), []);
  const deferred = useDeferredValue(Number(amount.replace(",", ".")) || 0);
  return (
    <div className="stack">
      <div className="field-pair">
        <div>
          <label htmlFor="amt">You send (USDC)</label>
          <input id="amt" className="amount-input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <CurrencySelect value={fiat} onChange={setFiat} />
      </div>
      <div style={{ maxWidth: "14rem" }}>
        <HomeCurrencySelect value={home} onChange={setHome} />
      </div>
      <QuoteView fiat={fiat} amount={deferred} home={home} />
      <Link className="btn wide" href={`/send?amount=${encodeURIComponent(amount)}&fiat=${fiat}`}>
        Send {amount || "0"} USDC as a link
      </Link>
    </div>
  );
}
