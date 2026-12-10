"use client";
import { useEffect } from "react";
import useSWR from "swr";
import { fetcher, type QuoteResponse } from "@/lib/api-types";
import { saveAlerts, useAlerts } from "@/lib/alerts";
import { alertHit } from "@/lib/domain/alerts";
import { formatFiat } from "@/lib/domain/money";
import { getCorridor } from "@/lib/corridors";

/** Checks pending rate alerts once a minute against live quotes, and shows the ones that were reached. */
export default function AlertWatcher() {
  const alerts = useAlerts();
  const fiats = [...new Set(alerts.filter((a) => !a.hit).map((a) => a.fiat))].sort();
  const { data } = useSWR<Record<string, QuoteResponse>>(
    fiats.length ? ["alert-quotes", ...fiats] : null,
    async () => Object.fromEntries(await Promise.all(fiats.map(async (f) => [f, await fetcher<QuoteResponse>(`/api/quote?fiat=${f}&amount=100`)]))),
    { refreshInterval: 60_000 },
  );

  useEffect(() => {
    if (!data) return;
    let changed = false;
    const next = alerts.map((a) => {
      const best = data[a.fiat]?.quote.bestReachable ?? null;
      if (!best || !alertHit(a, best.rate)) return a;
      changed = true;
      notify(`${a.fiat} rate reached`, `${fmt(best.rate, a.fiat)} per dollar at ${best.venueName}.`);
      return { ...a, hit: { rate: best.rate, venue: best.venueName, at: Date.now() } };
    });
    if (changed) saveAlerts(next);
  }, [data, alerts]);

  const hits = alerts.filter((a) => a.hit);
  if (!hits.length) return null;
  return (
    <div className="alert-banner glass" role="status">
      {hits.map((a) => (
        <p key={a.id} className="row">
          <span>
            Rate alert reached: {fmt(a.hit!.rate, a.fiat)} per dollar at {a.hit!.venue}, your target was {fmt(a.target, a.fiat)}.{" "}
            <a href={`/send?fiat=${a.fiat}`}>Send now</a>
          </span>
          <button className="linkish" onClick={() => saveAlerts(alerts.filter((x) => x.id !== a.id))}>
            Dismiss
          </button>
        </p>
      ))}
    </div>
  );
}

const fmt = (v: number, fiat: string) => formatFiat(v, fiat, getCorridor(fiat)?.locale);

function notify(title: string, body: string) {
  // A banner is the main signal; a system notification is a bonus where the browser allows one from a page.
  try {
    if ("Notification" in window && Notification.permission === "granted") new Notification(title, { body, icon: "/icon-192.png" });
  } catch {}
}
