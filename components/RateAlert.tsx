"use client";
import { useState } from "react";
import useSWR from "swr";
import { fetcher, type HistoryResponse } from "@/lib/api-types";
import { saveAlerts, useAlerts } from "@/lib/alerts";
import { daysAtOrAbove } from "@/lib/domain/alerts";
import { formatFiat } from "@/lib/domain/money";

/** "Not a good day? Tell me when it is." Sets a rate alert for one currency, from the live best rate. */
export function RateAlertPanel({ fiat, locale, bestRate, venue }: { fiat: string; locale: string; bestRate: number; venue: string }) {
  const alerts = useAlerts();
  const mine = alerts.filter((a) => a.fiat === fiat);
  const [input, setInput] = useState("");
  const suggested = Math.ceil(bestRate * 1.005);
  const target = input === "" ? suggested : Number(input);
  const { data: hist } = useSWR<HistoryResponse>(`/api/history?fiat=${fiat}&rate=${bestRate.toFixed(4)}`, fetcher, {
    revalidateOnFocus: false,
  });
  const reach = hist && Number.isFinite(target) ? daysAtOrAbove(hist.prices, target) : null;
  const fmt = (v: number) => formatFiat(v, fiat, locale);

  async function add() {
    if (!Number.isFinite(target) || target <= 0) return;
    saveAlerts([...alerts, { id: crypto.randomUUID(), fiat, target, createdAt: Date.now() }]);
    setInput("");
    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission().catch(() => "denied");
    }
  }

  return (
    <section className="panel stack" aria-labelledby="alert">
      <h2 id="alert">Not a good day? Get told when it is</h2>
      <p className="small muted">
        Right now the best rate you can reach is {fmt(bestRate)} per dollar at {venue}.
      </p>
      <div>
        <label htmlFor="alert-target">Tell me when one dollar gets at least</label>
        <input
          id="alert-target"
          inputMode="numeric"
          value={input}
          placeholder={String(suggested)}
          onChange={(e) => setInput(e.target.value.replace(/[^\d.]/g, ""))}
        />
      </div>
      {reach && reach.total > 0 ? (
        <p className="small muted">
          {fmt(target)} or more was reached on {reach.days} of the last {reach.total} days (CoinGecko daily prices).
        </p>
      ) : null}
      <button className="btn secondary wide" onClick={add} disabled={!Number.isFinite(target) || target <= 0}>
        Set rate alert
      </button>
      {mine.length ? (
        <ul className="alerts">
          {mine.map((a) => (
            <li key={a.id} className="row small">
              <span>
                {fmt(a.target)} per dollar{a.hit ? `: reached ${fmt(a.hit.rate)} at ${a.hit.venue}` : ", waiting"}
              </span>
              <button className="linkish" onClick={() => saveAlerts(alerts.filter((x) => x.id !== a.id))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="small muted">
        Landed checks your alerts every minute while any Landed page is open in this browser, and shows a banner (plus a
        notification, if you allow it) when one is reached.
      </p>
    </section>
  );
}
