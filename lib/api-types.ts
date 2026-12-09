import type { Source } from "@/lib/coingecko/client";
import type { Quote } from "@/lib/domain/quote";
import type { PegCheck } from "@/lib/domain/peg";
import type { RateVerdict } from "@/lib/domain/percentile";

export type QuoteResponse = {
  quote: Quote;
  peg: PegCheck | null;
  home: { code: string; perUsd: number; cost: number } | null;
  corridor: { fiat: string; country: string; flag: string; locale: string };
  sources: Source[];
  asOf: string;
  error?: string;
};

export type HistoryResponse = { prices: [number, number][]; verdict: RateVerdict | null; source: Source; error?: string };

export type CorridorSummary = { fiat: string; country: string; flag: string; locale: string; sendable: boolean };

export const fetcher = async <T,>(url: string): Promise<T> => {
  const r = await fetch(url);
  const body = await r.json();
  if (!r.ok) throw new Error(body?.error ?? `Request failed (${r.status})`);
  return body as T;
};
