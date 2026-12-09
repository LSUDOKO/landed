import { isAddress } from "@solana/kit";
import { buildSwap, type JupiterQuote } from "@/lib/jupiter";
import { getNetwork, getStable } from "@/lib/solana/config";
import { bad, json } from "@/lib/http";

/** Builds the unsigned Jupiter swap for the sender's wallet. Mainnet only, and only exact-out swaps into USDC. */
export async function POST(req: Request) {
  if (getNetwork() !== "mainnet") return bad("Swaps run on mainnet only. On the test network, pay with test USDC.", 409);
  const body = (await req.json().catch(() => null)) as { quote?: JupiterQuote; user?: string } | null;
  const q = body?.quote;
  if (!q || !body?.user || !isAddress(body.user)) return bad("Send the quote and your wallet address.");
  if (q.outputMint !== getStable("USDC", "mainnet")!.mint || q.swapMode !== "ExactOut") return bad("Only exact swaps into USDC are allowed.");
  try {
    return json(await buildSwap(q, body.user));
  } catch (e) {
    return bad(e instanceof Error ? e.message : "Jupiter could not build the swap.", 502);
  }
}
