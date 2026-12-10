import { type Instruction, type TransactionSigner } from "@solana/kit";
import { getCreateAssociatedTokenIdempotentInstruction, getTransferCheckedInstruction } from "@solana-program/token";
import { getAddMemoInstruction } from "@solana-program/memo";
import { SPL_MEMO_PROGRAM, ata, type Destination } from "./claimLink";
import type { Address } from "@solana/kit";

export type PayArgs = {
  payer: TransactionSigner;
  /** Where the dollars go: a wallet (its token account is created if missing) or an exchange's token account. */
  destination: Destination;
  mint: Address;
  decimals: number;
  amount: bigint;
  /** The quote the payer saw, recorded on-chain the same way a link records it. */
  memo?: string;
};

/**
 * A request paid directly: one transaction from the payer's wallet to the recipient's deposit address.
 * No link in between, so there is nothing to claim and nothing to cancel: it is final when it confirms.
 */
export async function buildPayInstructions(a: PayArgs): Promise<Instruction[]> {
  if (a.amount <= 0n) throw new Error("Amount must be greater than zero.");
  const source = await ata(a.payer.address, a.mint);
  const ixs: Instruction[] = [];
  let destination: Address;
  if (a.destination.kind === "owner") {
    if (a.destination.owner === a.payer.address) throw new Error("That is your own wallet. Paste the address of the person you are paying.");
    destination = await ata(a.destination.owner, a.mint);
    // Idempotent: costs the payer the token-account rent only when the recipient has never held this coin.
    if (!a.destination.tokenAccountExists) {
      ixs.push(getCreateAssociatedTokenIdempotentInstruction({ payer: a.payer, ata: destination, owner: a.destination.owner, mint: a.mint }));
    }
  } else {
    destination = a.destination.tokenAccount;
    if (destination === source) throw new Error("That is your own USDC account. Paste the address of the person you are paying.");
  }
  ixs.push(getTransferCheckedInstruction({ source, mint: a.mint, destination, authority: a.payer, amount: a.amount, decimals: a.decimals }));
  if (a.memo) ixs.push(getAddMemoInstruction({ memo: a.memo }, { programAddress: SPL_MEMO_PROGRAM }));
  return ixs;
}
