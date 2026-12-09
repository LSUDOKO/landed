"use client";
import Link from "next/link";
import { useState } from "react";
import { useDeferredValue } from "react";
import { QuoteView } from "./QuoteView";
import { CurrencySelect } from "./CurrencySelect";

export function HomeQuote() {
  const [amount, setAmount] = useState("25");
  const [fiat, setFiat] = useState("IDR");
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
      <QuoteView fiat={fiat} amount={deferred} />
      <Link className="btn wide" href={`/send?amount=${encodeURIComponent(amount)}&fiat=${fiat}`}>
        Send {amount || "0"} USDC as a link
      </Link>
    </div>
  );
}
