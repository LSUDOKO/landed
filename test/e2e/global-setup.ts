import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createSolanaRpc, createKeyPairSignerFromPrivateKeyBytes, getBase58Decoder, lamports } from "@solana/kit";
import { AccountState, TOKEN_PROGRAM_ADDRESS, getMintEncoder, getTokenEncoder } from "@solana-program/token";
import { ata } from "@/lib/solana/claimLink";
import { getStable } from "@/lib/solana/config";

const DIR = join(process.cwd(), "test-results", "e2e-chain");
export const STATE_FILE = join(DIR, "state.json");
export const START_USDC = 100_000_000n; // 100 USDC

const b64 = (bytes: ArrayLike<number>) => Buffer.from(Uint8Array.from(bytes)).toString("base64");

function accountFile(name: string, pubkey: string, owner: string, data: ArrayLike<number>, lamportsAmount: number) {
  const path = join(DIR, `${name}.json`);
  writeFileSync(
    path,
    JSON.stringify({
      pubkey,
      account: { lamports: lamportsAmount, data: [b64(data), "base64"], owner, executable: false, rentEpoch: 0, space: data.length },
    }),
  );
  return path;
}

export default async function globalSetup() {
  rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  const usdc = getStable("USDC", "devnet")!;

  const senderSeed = crypto.getRandomValues(new Uint8Array(32));
  const sender = await createKeyPairSignerFromPrivateKeyBytes(senderSeed);
  const senderAta = await ata(sender.address, usdc.mint);

  const mintFile = accountFile(
    "mint",
    usdc.mint,
    TOKEN_PROGRAM_ADDRESS,
    getMintEncoder().encode({ mintAuthority: sender.address, supply: START_USDC, decimals: 6, isInitialized: true, freezeAuthority: null }),
    1_461_600,
  );
  const ataFile = accountFile(
    "sender-ata",
    senderAta,
    TOKEN_PROGRAM_ADDRESS,
    getTokenEncoder().encode({
      mint: usdc.mint,
      owner: sender.address,
      amount: START_USDC,
      delegate: null,
      state: AccountState.Initialized,
      isNative: null,
      delegatedAmount: 0n,
      closeAuthority: null,
    }),
    2_039_280,
  );

  const validator = spawn(
    "solana-test-validator",
    ["--reset", "--quiet", "--ledger", join(DIR, "ledger"), "--account", usdc.mint, mintFile, "--account", senderAta, ataFile],
    { stdio: "ignore", detached: false },
  );
  const rpc = createSolanaRpc("http://127.0.0.1:8899");
  for (let i = 0; ; i++) {
    try {
      if ((await rpc.getHealth().send()) === "ok") break;
    } catch {}
    if (i > 120) throw new Error("solana-test-validator did not start");
    await new Promise((r) => setTimeout(r, 500));
  }
  const sig = await rpc.requestAirdrop(sender.address, lamports(5_000_000_000n)).send();
  for (let i = 0; i < 60; i++) {
    const st = await rpc.getSignatureStatuses([sig]).send();
    if (st.value[0]?.confirmationStatus === "confirmed" || st.value[0]?.confirmationStatus === "finalized") break;
    await new Promise((r) => setTimeout(r, 500));
  }

  writeFileSync(STATE_FILE, JSON.stringify({ senderSeed: getBase58Decoder().decode(senderSeed) }));
  return async () => {
    validator.kill("SIGTERM");
  };
}
