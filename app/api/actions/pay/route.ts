import {
  address,
  appendTransactionMessageInstructions,
  compileTransaction,
  createNoopSigner,
  createTransactionMessage,
  getBase64EncodedWireTransaction,
  isAddress,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
} from "@solana/kit";
import { GET as quoteRoute } from "@/app/api/quote/route";
import { actionError, actionHeaders, actionJson } from "@/lib/actions";
import type { QuoteResponse } from "@/lib/api-types";
import { getCorridor } from "@/lib/corridors";
import { encodeMemo } from "@/lib/domain/memo";
import { formatFiat, toBaseUnits } from "@/lib/domain/money";
import { getRpc, resolveDestination } from "@/lib/solana/chain";
import { getNetwork, getStable } from "@/lib/solana/config";
import { buildPayInstructions } from "@/lib/solana/pay";

/**
 * "Pay a request" as a Solana Action, so a request can be paid from a Blink, a wallet or a QR code as well as from
 * the /pay page. GET describes it (with what it is worth today, from live CoinGecko data); POST returns the unsigned
 * transfer for the payer's wallet to sign. Nothing here ever holds a key.
 */
type Parsed = { to: string; usdc: string | null; fiat: string; name: string | null };

function parse(url: URL): Parsed | string {
  const to = url.searchParams.get("to") ?? "";
  if (!isAddress(to)) return "This request has no valid deposit address.";
  const fiat = (url.searchParams.get("fiat") ?? "IDR").toUpperCase();
  if (!getCorridor(fiat)) return "This request is for a currency Landed does not cover.";
  const usdc = url.searchParams.get("usdc");
  if (usdc !== null && usdc !== "{usdc}") {
    const units = toBaseUnits(usdc, 6);
    if (!units || units <= 0n || units > 100_000_000_000n) return "The amount must be between 0.01 and 100,000 dollars.";
  }
  // Shown inside wallets, so keep it to plain letters: a name is a label, never an instruction.
  const name = (url.searchParams.get("n") ?? "").replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, 24) || null;
  return { to, usdc: usdc === "{usdc}" ? null : usdc, fiat, name };
}

async function quoteFor(req: Request, fiat: string, amount: string): Promise<QuoteResponse | null> {
  // Same code path as the site's own quote, called directly: no network hop to ourselves.
  const res = await quoteRoute(new Request(new URL(`/api/quote?fiat=${fiat}&amount=${amount}`, req.url)));
  return res.ok ? ((await res.json()) as QuoteResponse) : null;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const p = parse(url);
  if (typeof p === "string") return actionError(p);
  const corridor = getCorridor(p.fiat)!;
  const self = `/api/actions/pay?to=${p.to}&fiat=${p.fiat}${p.name ? `&n=${encodeURIComponent(p.name)}` : ""}`;
  const q = await quoteFor(req, p.fiat, p.usdc ?? "25");
  const route = q?.quote.bestReachable ?? q?.quote.bestOverall ?? null;
  const worth = route
    ? p.usdc
      ? `Today that is about ${formatFiat(route.net, p.fiat, corridor.locale)} at ${route.venueName}`
      : `Today one dollar is about ${formatFiat(route.rate, p.fiat, corridor.locale)} at ${route.venueName}`
    : `Rates for ${corridor.country} are unavailable right now`;
  const who = p.name ?? "Someone";
  return actionJson({
    type: "action",
    icon: new URL("/icon-512.png", url.origin).toString(),
    title: p.usdc ? `${who} asked for ${p.usdc} USDC` : `Send dollars to ${p.name ?? "family"}`,
    description: `${worth} (live CoinGecko data). The dollars go straight to their deposit address on Solana${getNetwork() === "devnet" ? " (test network)" : ""}. Only pay people you know.`,
    label: p.usdc ? `Send ${p.usdc} USDC` : "Send",
    links: {
      actions: p.usdc
        ? [{ type: "transaction", label: `Send ${p.usdc} USDC`, href: `${self}&usdc=${p.usdc}` }]
        : [{ type: "transaction", label: "Send", href: `${self}&usdc={usdc}`, parameters: [{ name: "usdc", label: "Dollars to send", required: true, type: "number" }] }],
    },
  });
}

export async function POST(req: Request) {
  const p = parse(new URL(req.url));
  if (typeof p === "string") return actionError(p);
  if (!p.usdc) return actionError("Enter how many dollars to send.");
  const body = (await req.json().catch(() => null)) as { account?: unknown } | null;
  if (typeof body?.account !== "string" || !isAddress(body.account)) return actionError("The wallet did not send a valid account.");
  const stable = getStable("USDC")!;
  const units = toBaseUnits(p.usdc, stable.decimals)!;
  try {
    const rpc = getRpc();
    const payer = createNoopSigner(address(body.account));
    const [destination, q, { value: blockhash }] = await Promise.all([
      resolveDestination(rpc, p.to, stable.mint),
      quoteFor(req, p.fiat, p.usdc),
      rpc.getLatestBlockhash({ commitment: "confirmed" }).send(),
    ]);
    const route = q?.quote.bestReachable ?? q?.quote.bestOverall ?? null;
    const memo = route ? encodeMemo({ fiat: p.fiat, rate: route.rate, venue: route.venueId, token: "USDC", amount: units, ts: Math.floor(Date.now() / 1000) }) : undefined;
    const ixs = await buildPayInstructions({ payer, destination, mint: stable.mint, decimals: stable.decimals, amount: units, memo });
    const tx = compileTransaction(
      pipe(
        createTransactionMessage({ version: 0 }),
        (m) => setTransactionMessageFeePayerSigner(payer, m),
        (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
        (m) => appendTransactionMessageInstructions(ixs, m),
      ),
    );
    const corridor = getCorridor(p.fiat)!;
    return actionJson({
      type: "transaction",
      transaction: getBase64EncodedWireTransaction(tx),
      message: route ? `Sent ${p.usdc} USDC: about ${formatFiat(route.net, p.fiat, corridor.locale)} at ${route.venueName} today.` : `Sent ${p.usdc} USDC.`,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    // The RPC library's own errors are codes, not sentences: say what to do instead.
    if (!msg || msg.startsWith("Solana error")) return actionError("Landed could not reach Solana just now. Open the request link in a browser and pay from there.", 502);
    return actionError(msg);
  }
}

export const OPTIONS = () => new Response(null, { status: 204, headers: actionHeaders() });
