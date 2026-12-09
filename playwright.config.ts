import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end suite: a real solana-test-validator (with a USDC mint planted at the devnet USDC address) plus a
 * Next dev server pointed at it. Exercises fund, claim and cancel through the real UI and real RPC.
 */
export const E2E_RPC = "http://127.0.0.1:8899";
export const E2E_PORT = 3457;

process.env.NEXT_PUBLIC_SOLANA_NETWORK = "devnet";
process.env.NEXT_PUBLIC_SOLANA_RPC_URL = E2E_RPC;

export default defineConfig({
  testDir: "test/e2e",
  timeout: 120_000,
  workers: 1,
  globalSetup: "./test/e2e/global-setup.ts",
  use: { baseURL: `http://localhost:${E2E_PORT}`, ...devices["Desktop Chrome"], trace: "retain-on-failure" },
  webServer: {
    command: `pnpm exec next dev -p ${E2E_PORT}`,
    url: `http://localhost:${E2E_PORT}`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      NEXT_PUBLIC_SOLANA_NETWORK: "devnet",
      NEXT_PUBLIC_SOLANA_RPC_URL: E2E_RPC,
    },
  },
});
