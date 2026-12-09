"use client";
/** The sender's own links, kept only in this browser. The secret lets the sender cancel an unclaimed link. */
export type SavedLink = {
  secret: string;
  link: string;
  /** The wallet that funded the link. Cancel always refunds here, never to an address read from chain history. */
  sender: string;
  amount: string;
  token: "USDC" | "USDT";
  fiat: string;
  venue: string;
  rate: number;
  fundingSignature: string;
  createdAt: number;
  network: string;
};

const KEY = "landed:links:v1";

export function loadLinks(): SavedLink[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as SavedLink[];
  } catch {
    return [];
  }
}

export function saveLink(l: SavedLink) {
  localStorage.setItem(KEY, JSON.stringify([l, ...loadLinks().filter((x) => x.link !== l.link)]));
}

export function claimUrl(secret: string) {
  return `${window.location.origin}/c#k=${secret}`;
}
