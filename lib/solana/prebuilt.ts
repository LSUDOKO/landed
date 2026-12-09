import {
  getBase58Decoder,
  getBase64Encoder,
  getBase64EncodedWireTransaction,
  getTransactionDecoder,
  isTransactionModifyingSigner,
  isTransactionSendingSigner,
  type Signature,
  type TransactionSigner,
} from "@solana/kit";
import type { Rpc } from "./chain";

/**
 * Simulate, sign and send a transaction someone else built (Jupiter), then wait for it. The wallet signs; Landed
 * never sees a key. Fails fast if the swap would fail, or if its blockhash expires before it lands.
 */
export async function sendPrebuilt(rpc: Rpc, signer: TransactionSigner, base64: string, lastValidBlockHeight: number): Promise<Signature> {
  const tx = getTransactionDecoder().decode(getBase64Encoder().encode(base64));
  const unsigned = getBase64EncodedWireTransaction(tx);
  const sim = await rpc.simulateTransaction(unsigned, { encoding: "base64", sigVerify: false, commitment: "confirmed" }).send();
  if (sim.value.err) throw new Error("The swap would fail right now (simulation rejected it). Nothing was sent; try again in a moment.");

  let sig: Signature;
  if (isTransactionModifyingSigner(signer)) {
    const [signed] = await signer.modifyAndSignTransactions([tx]);
    sig = getBase58Decoder().decode(signed.signatures[signer.address]!) as Signature;
    await rpc.sendTransaction(getBase64EncodedWireTransaction(signed), { encoding: "base64", preflightCommitment: "confirmed" }).send();
  } else if (isTransactionSendingSigner(signer)) {
    const [bytes] = await signer.signAndSendTransactions([tx]);
    sig = getBase58Decoder().decode(bytes) as Signature;
  } else {
    throw new Error("This wallet can't sign a prepared transaction.");
  }

  for (;;) {
    const { value } = await rpc.getSignatureStatuses([sig]).send();
    const s = value[0];
    if (s?.err) throw new Error("The swap failed on-chain. Your tokens were not swapped.");
    if (s?.confirmationStatus === "confirmed" || s?.confirmationStatus === "finalized") return sig;
    const height = await rpc.getBlockHeight({ commitment: "confirmed" }).send();
    if (height > BigInt(lastValidBlockHeight)) throw new Error("The swap expired before it landed. Nothing was swapped; try again.");
    await new Promise((r) => setTimeout(r, 1200));
  }
}
