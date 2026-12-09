import { type Address, type Instruction, type TransactionSigner, address, lamports } from "@solana/kit";
import {
  TOKEN_PROGRAM_ADDRESS,
  findAssociatedTokenPda,
  getCloseAccountInstruction,
  getCreateAssociatedTokenIdempotentInstruction,
  getTransferCheckedInstruction,
} from "@solana-program/token";
import { getTransferSolInstruction } from "@solana-program/system";
import { getAddMemoInstruction } from "@solana-program/memo";

/**
 * Classic SPL Memo v2. Explorers and the RPC `memo` field (getSignaturesForAddress) recognise it; the
 * @solana-program/memo package defaults to a newer program id, so pin this one.
 */
export const SPL_MEMO_PROGRAM = address("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");

/** Base fee for a single-signature transaction with no priority fee. */
export const BASE_FEE = 5_000n;

/**
 * Rent-exempt minimums, read from the cluster (`getMinimumBalanceForRentExemption`), never hard-coded: mainnet
 * rent was lowered in 2026 and a token account now costs 1,488,440 lamports instead of 2,039,280.
 */
export type RentInfo = { tokenAccount: bigint; systemAccount: bigint };

/**
 * SOL put into a link so the recipient never needs SOL. It covers creating the recipient's token account if missing,
 * keeps the link wallet rent-exempt while that happens (the runtime rejects a balance between zero and the rent
 * minimum after any instruction), and pays the sweep fee. All of it except what was spent goes back to the sender.
 */
export function linkSolLamports(rent: RentInfo): bigint {
  return rent.tokenAccount + rent.systemAccount + BASE_FEE;
}

export async function ata(owner: Address, mint: Address): Promise<Address> {
  const [pda] = await findAssociatedTokenPda({ owner, mint, tokenProgram: TOKEN_PROGRAM_ADDRESS });
  return pda;
}

export type FundLinkArgs = {
  sender: TransactionSigner;
  link: Address;
  mint: Address;
  decimals: number;
  amount: bigint;
  memo: string;
  rent: RentInfo;
};

/** Sender signs: create the link's token account, move the stablecoin in, add fee SOL, record the quote in a memo. */
export async function buildFundLinkInstructions(a: FundLinkArgs): Promise<Instruction[]> {
  if (a.amount <= 0n) throw new Error("Amount must be greater than zero.");
  const senderAta = await ata(a.sender.address, a.mint);
  const linkAta = await ata(a.link, a.mint);
  return [
    getCreateAssociatedTokenIdempotentInstruction({ payer: a.sender, ata: linkAta, owner: a.link, mint: a.mint }),
    getTransferCheckedInstruction({
      source: senderAta,
      mint: a.mint,
      destination: linkAta,
      authority: a.sender,
      amount: a.amount,
      decimals: a.decimals,
    }),
    getTransferSolInstruction({ source: a.sender, destination: a.link, amount: lamports(linkSolLamports(a.rent)) }),
    getAddMemoInstruction({ memo: a.memo }, { programAddress: SPL_MEMO_PROGRAM }),
  ];
}

export type Destination =
  | { kind: "owner"; owner: Address; tokenAccountExists: boolean }
  | { kind: "tokenAccount"; tokenAccount: Address };

export type SweepArgs = {
  link: TransactionSigner;
  /** Where the stablecoin goes. */
  destination: Destination;
  /** Who gets the leftover SOL and the closed account's rent: always the original sender. */
  refundTo: Address;
  mint: Address;
  decimals: number;
  /** Stablecoin balance of the link's token account (base units). */
  amount: bigint;
  /** SOL balance of the link wallet itself (lamports). */
  linkLamports: bigint;
  rent: RentInfo;
  memo?: string;
};

/**
 * Link key signs: send every stablecoin unit to the destination, close the link's token account (rent → sender),
 * and drain the link wallet's SOL to the sender, so the link ends with exactly zero of everything.
 */
export async function buildSweepInstructions(a: SweepArgs): Promise<Instruction[]> {
  const linkAta = await ata(a.link.address, a.mint);
  const ixs: Instruction[] = [];
  let destTokenAccount: Address;
  let rentSpent = 0n;

  if (a.destination.kind === "owner") {
    destTokenAccount = await ata(a.destination.owner, a.mint);
    if (!a.destination.tokenAccountExists) {
      ixs.push(
        getCreateAssociatedTokenIdempotentInstruction({
          payer: a.link,
          ata: destTokenAccount,
          owner: a.destination.owner,
          mint: a.mint,
        }),
      );
      rentSpent = a.rent.tokenAccount;
    }
  } else {
    destTokenAccount = a.destination.tokenAccount;
  }

  if (a.amount > 0n) {
    ixs.push(
      getTransferCheckedInstruction({
        source: linkAta,
        mint: a.mint,
        destination: destTokenAccount,
        authority: a.link,
        amount: a.amount,
        decimals: a.decimals,
      }),
    );
  }
  ixs.push(getCloseAccountInstruction({ account: linkAta, destination: a.refundTo, owner: a.link }));

  const leftover = a.linkLamports - BASE_FEE - rentSpent;
  if (leftover < 0n) throw new Error("The link does not hold enough SOL to pay for the claim.");
  if (leftover > 0n) {
    ixs.push(getTransferSolInstruction({ source: a.link, destination: a.refundTo, amount: lamports(leftover) }));
  }
  if (a.memo) ixs.push(getAddMemoInstruction({ memo: a.memo }, { programAddress: SPL_MEMO_PROGRAM }));
  return ixs;
}
