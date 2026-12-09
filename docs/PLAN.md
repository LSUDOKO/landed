# Landed: build plan

Written on 9 Dec 2026 for the Long Tail (CoinGecko × Superteam) Consumer Apps track. The judging criteria are
usefulness, CoinGecko data at work, execution (it runs from the README), Solana integration, and design and demo.
The track asks one extra question: could someone new to crypto use it without help?

## Principles

- **Every number has a source.** Each figure on screen comes from a CoinGecko call, is labelled "Data by CoinGecko API",
  and can be traced in the "Where this number comes from" panel.
- **No mock data in the product.** Tests use responses recorded from the real CoinGecko API (in `test/fixtures/`).
  When a field is missing, the UI says so; it never fills in a guess. For example, CoinGecko returns
  `bid_ask_spread_percentage: null` for Indodax, so the UI says "spread not reported" instead of assuming one.
- **No database.** All state lives on-chain or in the user's browser:
  - the claim link carries its own key;
  - the memo carries the quote;
  - the sender's link history sits in `localStorage`.
- **The key stays server-side.** CoinGecko is only called from Next.js route handlers, through a TTL cache. Its key is
  never shipped to the browser.
- **Network is set by the environment.** `NEXT_PUBLIC_SOLANA_NETWORK=mainnet|devnet`. Devnet uses a devnet USDC mint so
  judges can test for free. Rates are always live mainnet market data, and the UI says so.

## Architecture

```
app/                     Next.js 16 App Router
  page.tsx               Landing + live quote widget
  send/                  Send flow: amount → quote → pay token → review → sign → share link
  c/                     Claim page (secret in #fragment, never sent to server)
  r/[signature]/         Receipt: reads tx from chain, verifies memo quote hash, rate at send vs now/claim
  history/               Sender's links (localStorage) + monthly statement
  api/
    quote/               Landed quote for amount + corridor (tickers, depth, trust, reference rate)
    corridors/           Supported corridors + verification status
    history/             90/365-day rate series + percentile
    rate-at/             Rate at a timestamp (market_chart/range)
    peg/                 USDC on-chain (Solana DEX) price vs aggregate price
    wallet/[address]/    Sender holdings valued in recipient currency (Analyst endpoint; graceful fallback)
    token-safety/        Token info, pools, top holders → safe-to-convert verdict
    stream-token/        (only if WebSocket is used) short-lived proxy; key never exposed
lib/
  coingecko/client.ts    Typed fetch, plan detection (pro/demo/public), retries, TTL cache, call log for provenance
  coingecko/types.ts
  domain/quote.ts        Pure: tickers → ranked cash-out venues → landed amount
  domain/percentile.ts   Pure: rate series → percentile + plain-language verdict
  domain/peg.ts          Pure: peg check
  domain/safety.ts       Pure: token info/pools/holders → verdict + reasons
  domain/memo.ts         Pure: quote ↔ memo string, quote hash (sha-256)
  domain/money.ts        Pure: base units, formatting per currency
  corridors.ts           Corridor config with verified deposit-network sources
  solana/claimLink.ts    Build instructions: fund link, sweep, cancel (pure instruction builders)
  solana/secret.ts       Seed ↔ base58 fragment, keypair signer from seed
  solana/jupiter.ts      Jupiter quote + swap-instructions → Kit instructions, fair-price guard
  solana/config.ts       Network, RPC, USDC mint per cluster
components/              UI (client components only where hooks are needed)
test/
  unit/                  Vitest: domain logic against real recorded fixtures
  solana/                LiteSVM: fund → sweep, fund → cancel, sweep into existing token account, exact SOL drain
  e2e/                   Playwright: quote widget, send flow up to wallet prompt, claim page renders from fragment
```

## Features (priority order)

### Findings from the live API (9 Dec 2026) that shape the design

**Indonesian venues** (`/coins/{id}/tickers?exchange_ids=…&depth=true`). Six routes, all `is_stale: false`:

| Venue | Pair | Last (IDR) | Spread | 2% depth (down) |
|---|---|---|---|---|
| Tokocrypto | USDC/IDR | 18,433 | 0.015% | $134k |
| Bittime | USDC/IDR | 18,425 | 0.033% | $295k |
| Indodax | USDC/IDR | 18,412 | **null** | **null** |
| Tokocrypto | USDT/IDR | 18,425 | 0.015% | $470k |
| Bittime | USDT/IDR | 18,418 | 0.015% | $378k |
| Indodax | USDT/IDR | 18,417 | **null** | **null** |

**Which venues can receive money over Solana:**
- **Indodax:** confirmed for USDC on Solana (Indodax blog, 8 Oct 2024).
- **Tokocrypto:** its own network table lists no USDC or USDT on Solana.
- **Bittime:** not confirmed.

So the app ranks **all** venues by rate but marks which ones it can actually deliver to over Solana. The answer is
"best rate you can reach", not just "best rate". Venues without confirmed Solana deposits show as "rate only".

**Indodax fees** (help.indodax.com fee page, effective 25 Nov 2026):
- Crypto deposits are free.
- Rupiah withdrawal to a bank costs Rp10.000 (plus Rp1.000 if verified by SMS OTP).
- The minimum bank withdrawal is Rp100.000.
- The minimum order is Rp25.000 on Pro (Rp10.000–24.999 goes through Lite).
- The trading fee is published as an image, so it is **not** assumed. The UI says "trading fee not included" and links
  the page.

**Naming rule.** When the spread is null, the figure is labelled "at last traded price (spread not reported)", never
"what lands".

**Design changes after review:**
- **Leftover SOL and rent go back to the sender, never to the destination.** The sender paid that SOL and rent, and dust
  sent to an exchange deposit address is never credited. The sender's address is the fee payer of the funding
  transaction.
- **Minimum guard.** Below Rp100.000 the claim page warns that Indodax will not pay it out to a bank on its own. Below
  the Rp25.000 Pro minimum order, it warns that the trade goes through Lite.
- **The claim link supports USDC and USDT mints.** Only verified routes are sendable; today that is USDC via Indodax.
- **No WebSocket.** It would need a server relay to keep the key private. The claim page polls REST every 30 s instead.

### P0: core loop
1. **Corridors.** IDR via Indodax is verified: Indodax accepts USDC on Solana (Indodax blog, 8 Oct 2024) and CoinGecko
   lists its USDC/IDR market. Other corridors (INR, PHP, TRY, BRL) are shown as "rates only" until their deposit network
   has been verified.
2. **Quote engine.**
   - Tickers come from `/coins/{usd-coin,tether}/tickers?exchange_ids=<country exchanges>&depth=true`.
   - Stale and anomalous tickers are dropped.
   - Venues are ranked by landed amount, with trust score shown.
   - Spread is applied when reported; depth is checked against the amount when reported.
   - The reference rate comes from `/simple/price`.
   - The sender's own currency is converted with `/exchange_rates`.
3. **Claim link.**
   - The browser creates a random 32-byte seed and uses it as a keypair.
   - **The fund transaction** (sender signs):
     - creates the link's USDC account (idempotent);
     - `transferChecked` USDC into it;
     - transfers SOL for fees;
     - adds a memo `landed:1|<hash>|<fiat>|<rate>|<venue>|<ts>|<amount>`.
4. **Claim page.**
   - Reads the link's balance and its funding memo, and shows the value in local currency at the venue's live rate.
   - **Sweep** (signed by the link key):
     - checks the destination: a wallet means its USDC account is derived; a USDC token account is used directly;
     - creates the destination USDC account if missing;
     - transfers all the USDC;
     - closes the link's token account;
     - drains the remaining SOL to the destination to the lamport.
5. **Cancel.** The sender can sweep an unclaimed link back to their own wallet.
6. **Receipt page.**
   - Parses the memo and checks the quote hash.
   - Shows the rate at send time (from the memo) against the rate at claim time and now (`market_chart/range`).
7. **Attribution and provenance.** A "Data by CoinGecko API" label under every number, plus a provenance panel listing
   the endpoint, parameters, time and cache age.

### P1
8. **Peg guard.** Compares `/onchain/simple/networks/solana/token_price/{USDC}` with `/simple/price`. If they differ by
   more than 0.5%, it warns and asks the sender to confirm before sending.
9. **"Good day to send?"** A 90-day percentile meter with a 1-year sparkline, from `/coins/usd-coin/market_chart`.
10. **History and monthly statement.** A local list of links, with on-chain status (claimed, unclaimed, cancelled), total
    sent and total landed.

### P2
11. **Send from any token.**
    - Lists holdings with `/onchain/wallets/{addr}/balances` (Analyst), falling back to RPC token accounts plus
      `/onchain/simple/networks/solana/token_price`.
    - Safety gate: `/onchain/networks/solana/tokens/{addr}/info` (mint and freeze authority, GT score), pool liquidity,
      and `top_holders`.
    - Jupiter ExactOut quote, with a fair-price guard against CoinGecko (reject if more than 3% worse), then swap.
12. **Live claim value.** Uses the CoinGecko WebSocket (`CGSimplePrice`) when the plan allows it, with REST polling as
    the fallback.

### P3
13. **Rate alert.** A browser notification while the tab is open (no backend). Server-side alerts are out of scope
    unless a store is added.
14. **Share.** WhatsApp and Telegram share buttons, and a QR code for the claim link.

## Tests

| Layer | Tool | What it proves |
|---|---|---|
| Domain | Vitest + real fixtures | Ranking, null spread and depth handling, percentile, memo round-trip and hash, safety verdicts |
| CoinGecko client | Vitest with mocked fetch | Plan headers (pro, demo, public), cache TTL, retry on 429, the key never appears in responses |
| Solana | LiteSVM | Fund → sweep → the recipient holds exact USDC, the link is closed, SOL is drained to 0; cancel; sweep into an existing token account |
| UI | Playwright | Quote widget renders live data and attribution; the claim page parses the fragment; no key appears in the client bundle |
| CI | GitHub Actions | typecheck, lint, unit + LiteSVM tests, build |

## Transaction versions

Fund and sweep transactions use **v0** on purpose. v1 is live on mainnet, but exchange deposit indexers that haven't
opted in can miss or misread v1 transactions, and the sweep is an exchange deposit. Both transactions are tiny, so v1
gains nothing. The Jupiter swap uses v1 when the wallet supports it, because it lets the swap fit without lookup tables.

## What the user must provide (`.env`)

- `COINGECKO_API_KEY` (Analyst key from the hackathon form) and `COINGECKO_API_PLAN=pro`
- `SOLANA_RPC_URL` / `NEXT_PUBLIC_SOLANA_RPC_URL`: a mainnet RPC (e.g. Helius free tier). The public RPC rate-limits.
- `NEXT_PUBLIC_SOLANA_NETWORK`
- Optional: `JUPITER_API_KEY`

## Changes made during the build (9 Dec 2026)

These override the sections above where they disagree.

- The memo carries the quote itself (`landed:1|FIAT|rate|venue|TOKEN|amount|unixSeconds`), not a hash of it. That way the
  receipt can show the quoted rate straight from the chain.
- Leftover SOL and the closed account's rent go back to the sender, not to the recipient. The recipient's destination is
  usually an exchange deposit address, where stray SOL is lost.
- Rent is read from the cluster. Mainnet rent fell in 2026, so hard-coded values were wrong.
- Routes are ranked by rate, not by net amount, because withdrawal fees are only known for some venues.
- Outliers are judged against the corridor's own median, with a ±25% sanity band against the global rate. India trades
  USDC at a real 8–10% premium.
- `/onchain/wallets/{address}/balances` supports EVM networks only, so it can't list a Solana sender's holdings. Sending
  from any token (Jupiter) was dropped from this version. The token-safety screen that depended on it was dropped too.
- The claim page polls; it does not use the CoinGecko WebSocket.
- Cancel refunds to the sender address saved on the sender's device. Claim refunds to the funding transaction's fee payer,
  found by reading the link's full signature history.
