# Landed in five minutes: a guide for judges

Demo video: https://youtu.be/MS-OST59t7E

Live site: https://landed.adoranto737.workers.dev (Solana **test network**: no real money moves. Exchange rates are
live mainnet market data from CoinGecko.)

Most of this needs no wallet. Steps 5 and 6 need a wallet on Devnet with free test tokens; setup takes two minutes
and is described there.

## 1. See what lands (no wallet)

Open the home page and scroll to **Type a number. Watch it land.** Type `100`, then switch the country to India.

What to notice: the amount is what arrives after the exchange's bank fee, each exchange is ranked, each is marked
*Reachable* or *Rate only*, and "Where these numbers come from" lists the CoinGecko endpoint behind every figure.

## 2. "They get exactly" (no wallet)

Open [/send](https://landed.adoranto737.workers.dev/send), choose **They get exactly**, type `500000`.

Landed works out the dollars from the live rate plus the bank fee and rounds up, so the recipient is never short.
The panel on the right shows the breakdown line by line.

## 3. Pay with any token, checked first (no wallet)

Still on `/send`, under **Pay with**, pick SOL or paste any Solana token address.

You get Jupiter's real quote, its markup over CoinGecko's market price, and CoinGecko's on-chain safety checks. (Swaps
themselves run on mainnet only, so the button stays off on the test network.)

## 4. Ask for money, and the Blink (no wallet)

Open [/request](https://landed.adoranto737.workers.dev/request). Type `500.000`, paste any Solana address, add a name.

You get a pay link and QR code. Open the pay link: it shows what the person will get today. The same request is a
**Solana Action**; its metadata, with the live CoinGecko value in the description, is at
`/api/actions/pay?to=<address>&usdc=27.65&fiat=IDR&n=Mum`, and `/actions.json` maps `/pay` links to it.

## 5. Send a link and claim it (wallet on Devnet)

1. In Phantom or Solflare, switch to **Devnet**. Get SOL at [faucet.solana.com](https://faucet.solana.com) and test
   USDC at [faucet.circle.com](https://faucet.circle.com) (choose Solana Devnet).
2. On `/send`, connect, and create a link for 2 USDC. Approve once.
3. Open the link in a private window (this is the recipient: no wallet there). Watch the value update live, paste any
   Devnet address, tick the box, claim.
4. Open **My links**: it shows as claimed, and the unused fee SOL is back in your wallet. Create another link and
   cancel it to see the refund.

Switch the claim page to **Bahasa Indonesia** with the buttons at the top; it does this by itself on a phone set to
Indonesian.

## 6. Pay a request (wallet on Devnet)

Open the pay link from step 4 with your wallet connected and pay. One transaction, straight to the address; the
request page, if still open, says the money arrived. The receipt page reads the quote back from the transaction's memo.

## 7. Check it without trusting us

```bash
pnpm install
pnpm test        # 40 unit and on-chain (LiteSVM) tests
pnpm test:e2e    # 6 flows through the real UI against a local Solana validator (needs the Solana CLI)
node scripts/check-ui.mjs https://landed.adoranto737.workers.dev   # every page, four screen sizes
```

The end-to-end suite includes the Blink path: it posts an account to the Action, signs the transaction that comes
back, sends it to the validator and checks both balances.

## What is not done

See [Limits](README.md#limits) in the README. In short: swaps are simulated, not executed; the Blink has not been
opened in a Blink client; rate alerts only run while a page is open; the recipient still needs an exchange account
to turn dollars into local money.

## Claim → code → check

Every claim the README makes, where it lives in the code, and how to check it yourself. The `curl` lines need no key
and no wallet. Checked 15 Dec 2026.

| # | Claim | Code | Check | Status |
|---|---|---|---|---|
| 1 | The landed amount comes from live CoinGecko order books for every exchange in the country | `lib/coingecko/api.ts` `tickers()`, `lib/domain/quote.ts` `buildQuote()` | `curl -s "https://landed.adoranto737.workers.dev/api/quote?fiat=IDR&amount=200"` → `quote.routes[]` with `lastPrice`, `spreadPct`, `depthUsd`, `withdrawalFee`, `net` | Verified |
| 2 | Exchanges are ranked with CoinGecko trust score | `lib/coingecko/api.ts` `exchangeDirectory()` | same call → `routes[].trustScore` | Verified |
| 3 | Every number names its CoinGecko endpoint and fetch time | `lib/coingecko/client.ts` (provenance record) | same call → `sources[]` with `endpoint`, `params`, `fetchedAt`, `cacheAgeSeconds` | Verified |
| 4 | USDC peg on Solana is checked | `lib/domain/peg.ts` `pegCheck()` | same call → `peg.onchainUsd`, `peg.deviationPct`, `peg.ok` | Verified |
| 5 | "Good day to send?" uses 90 days of history | `lib/domain/percentile.ts`, `app/api/history/route.ts` | `curl -s "https://landed.adoranto737.workers.dev/api/history?fiat=IDR"` → `prices[]` | Verified |
| 6 | CoinGecko client caches, merges duplicate requests, retries 429/5xx with `retry-after`, serves stale data | `lib/coingecko/client.ts` (`inflight`, `retry-after`, stale fallback) | `pnpm test` (`test/unit/coingecko-client.test.ts`) | Verified |
| 7 | Paying with another token shows the Jupiter markup over CoinGecko and CoinGecko's on-chain safety data | `app/api/swap-quote/route.ts`, `lib/domain/swap.ts`, `lib/coingecko/api.ts` `onchainTokenInfo()` | `/send` → **Pay with** → SOL | Verified in UI; swaps run on mainnet only |
| 8 | Funding is one transaction with a quote memo | `lib/solana/claimLink.ts`, `lib/domain/memo.ts` (`landed:1`) | `pnpm test:e2e` ("recipient claims a link into a fresh wallet…") | Verified on local validator |
| 9 | The receiver claims with no wallet and no SOL; the link pays exactly 5,000 lamports | `lib/solana/claimLink.ts`, `lib/solana/secret.ts` | `pnpm test:e2e` ("recipient claims a link into a fresh wallet; the link pays every fee…") | Verified on local validator |
| 10 | Unclaimed links can be cancelled and refunded to the original sender | `lib/solana/claimLink.ts` | `pnpm test:e2e` ("sender cancels an unclaimed link from My links…"; "dust sent to a link after funding cannot redirect the refund") | Verified on local validator |
| 11 | Every request is a Solana Action (Blink) showing the live CoinGecko value | `app/api/actions/pay/route.ts`, `app/actions.json/route.ts` | `curl -s "https://landed.adoranto737.workers.dev/api/actions/pay?to=9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM&usdc=27.65&fiat=IDR&n=Mum"` → `"type":"action"`, description "about Rp … at Indodax (live CoinGecko data)" | Verified |
| 12 | The claim page speaks Indonesian | claim page | `pnpm test:e2e` ("the claim page speaks Indonesian on an Indonesian phone…") | Verified |
| 13 | 40 unit and on-chain tests, 6 end-to-end flows, all in CI | `.github/workflows/ci.yml` | `pnpm test` → 40 passed; `pnpm test:e2e` → 6 flows | Verified 16 Dec 2026 (unit) |
| 14 | Live on Solana devnet with mainnet market data | `lib/solana/config.ts` | open the site: the "Test network" badge | Verified |

What is **not** claimed: no real users yet, devnet only (no real money moves), and swaps to USDC run on mainnet only.
See [Limits](README.md#limits).
