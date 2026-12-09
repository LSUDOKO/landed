/**
 * The quote a sender saw, written into the funding transaction's memo so it is recorded on-chain:
 *   landed:1|<FIAT>|<rate>|<venue>|<TOKEN>|<amount base units>|<unix seconds>
 * Memo text is untrusted input when read back: parseMemo validates every field and returns null on anything odd.
 */
export type MemoQuote = {
  fiat: string;
  rate: number;
  venue: string;
  token: "USDC" | "USDT";
  amount: bigint;
  ts: number;
};

const PREFIX = "landed:1";

export function encodeMemo(q: MemoQuote): string {
  if (!/^[A-Z]{3}$/.test(q.fiat)) throw new Error("bad fiat");
  if (!/^[a-z0-9_-]{1,40}$/.test(q.venue)) throw new Error("bad venue");
  if (!(q.rate > 0) || !Number.isFinite(q.rate)) throw new Error("bad rate");
  return [PREFIX, q.fiat, String(round(q.rate)), q.venue, q.token, q.amount.toString(), String(Math.floor(q.ts))].join("|");
}

export function parseMemo(text: string): MemoQuote | null {
  // RPC wraps memos: signature lists as `[12] landed:1|...`, program logs as `Memo (len 60): "landed:1|..."`.
  // Take the landed part only, up to a closing quote if there is one.
  const start = text.indexOf(PREFIX);
  if (start < 0) return null;
  const parts = text.slice(start).split('"')[0].trim().split("|");
  if (parts.length !== 7) return null;
  const [, fiat, rate, venue, token, amount, ts] = parts;
  if (!/^[A-Z]{3}$/.test(fiat) || !/^[a-z0-9_-]{1,40}$/.test(venue)) return null;
  if (token !== "USDC" && token !== "USDT") return null;
  if (!/^\d+(\.\d+)?$/.test(rate) || !/^\d{1,20}$/.test(amount) || !/^\d{9,11}$/.test(ts)) return null;
  return { fiat, rate: Number(rate), venue, token, amount: BigInt(amount), ts: Number(ts) };
}

const round = (n: number) => Math.round(n * 1e6) / 1e6;
