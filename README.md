# Landed

**Send dollars home as a link. See what lands before you send.**

Sending money home costs **6.36% on average** ([World Bank](https://remittanceprices.worldbank.org/homepage)), mostly hidden in the exchange rate. Landed shows the exact amount your family gets, from live CoinGecko order books, then moves it as a Solana USDC link they claim with no wallet. Live check: a $200 quote to Indonesia came out at full market value after fees (see [the evidence](#the-case-for-landed-with-evidence)).

Landed is a remittance app built for the [Long Tail: Consumer Apps with CoinGecko Data](https://superteam.fun/earn/hackathon/long-tail)
hackathon (1–15 Dec 2026).

**Live (devnet, test money only):** https://landed.adoranto737.workers.dev · **Judging? Start with [JUDGES.md](JUDGES.md)**, a five-minute walkthrough.

**Demo video (2 min 20 s):** _link added at submission_. It tells one story, Arif in Singapore sending money to his
sister Dewi in Jakarta, and in between shows the real app on the live site: the CoinGecko quote, the exchange comparison,
"they get exactly", the Indonesian claim page, requests and Blinks, paying with any token, rate alerts and where every
number comes from. How it was made: [film/](#the-demo-film).

![Landed home page: brush wordmark over a black-and-white street on a slow shutter](docs/screenshots/hero.png)

| Before you send | Pay with any token | Rate alerts | What the recipient sees |
|---|---|---|---|
| ![Live quote](docs/screenshots/home.png) | ![Jupiter swap checked against CoinGecko](docs/screenshots/pay-with-token.png) | ![Rate alert](docs/screenshots/rate-alert.png) | ![Live claim value](docs/screenshots/claim-live.png) |

| The send page | Paying a request |
|---|---|
| ![Send page: three steps and a live breakdown](docs/screenshots/send.png) | ![Pay page: what they will get, then one transaction](docs/screenshots/pay.png) |

![What you get: six brush-drawn feature cards](docs/screenshots/features.png)

You send USDC on Solana as a claim link. Before you send, Landed shows how many rupiah your family will get. The figure
comes from live CoinGecko market data for every exchange in their country. The person you send it to opens the link on any
phone. They need no wallet and no SOL. They paste their exchange's USDC deposit address and claim. The link pays its own
network fee.

## For judges: where each criterion shows up

| What the track asks | Where to look |
|---|---|
| **Usefulness:** a real problem for a specific user | A worker abroad sends about $200 home a month and never knows what arrives. Try the live quote on the home page: type 25, pick a country. |
| **CoinGecko data at work** | Every number on screen is CoinGecko data: exchange order-book tickers, trust scores, 90-day history, the dollar peg, token safety, fiat rates. See [How CoinGecko API is used](#how-coingecko-api-is-used); every figure has a "Where these numbers come from" panel with the endpoint and time. |
| **Execution:** works end to end, runs from the README | [Run it locally](#run-it-locally), then `pnpm test` (40 unit and on-chain tests) and `pnpm test:e2e` (6 flows through the real UI against a local Solana validator). `node scripts/check-ui.mjs` drives every page at four screen sizes. |
| **Solana integration** | Wallet Standard wallets, three kinds of transaction (fund a link, claim or cancel it, pay a request), an on-chain memo that records the quote, a Jupiter swap, and a **Solana Action (Blink)** for paying a request. See [How Solana is used](#how-solana-is-used). |
| **Design and demo** | One look across the site, drawn in code ([Design](#design)). Works with reduced motion, the keyboard and JavaScript off. |
| **Could someone new to crypto use it without help?** | The person receiving needs no wallet, no SOL and no app. They see their own currency first, the claim page speaks Indonesian on an Indonesian phone, and every step says what to do next. |

## The case for Landed, with evidence

Every claim below links to a public source or to the exact file in this repo, so a reviewer (human or AI) can check it
in one click.

### 1. A real problem, measured

| Fact | Source |
|---|---|
| Sending a remittance costs **6.36% of the amount on average** worldwide. | [World Bank, Remittance Prices Worldwide](https://remittanceprices.worldbank.org/homepage), Q3 2025 |
| The G20 and the UN Sustainable Development Goal 10.c target is **3%**. The world is still at double that. | [RPW Quarterly, Issue 54](https://remittanceprices.worldbank.org/sites/default/files/2026-04/RPW%5Fmain%5Freport%5Fand%5Fannex%5FQ325.pdf) |
| Much of the cost is hidden in the **exchange-rate margin**: "the total cost might not always be clear to customers". Example from the same dataset: a $15 fee plus a 3.18% rate margin turns into a 10.68% total cost. | [RPW methodology](https://remittanceprices.worldbank.org/methodology), [US to India corridor](https://remittanceprices.worldbank.org/corridor/United%20States/India) |
| Remittances to low- and middle-income countries: **$685 billion in 2024**, larger than foreign direct investment and aid combined. | [World Bank blog, Dec 2024](https://blogs.worldbank.org/en/peoplemove/in-2024--remittance-flows-to-low--and-middle-income-countries-ar) |
| Indonesia alone received **$17.6 billion in 2025**, a record. | [World Bank data, BX.TRF.PWKR.CD.DT](https://data.worldbank.org/indicator/BX.TRF.PWKR.CD.DT?locations=ID) |

**What this means for one family.** At the 6.36% global average, a worker sending $200 a month loses about **$12.70 a
month, roughly $150 a year**. At Indonesia's 2025 volume, the same average would be about **$1.1 billion a year** taken
from families (an illustration from the two figures above, not a measured Indonesian cost).

The worse part is that they don't know the number. The sender sees a fee. The real loss sits in a rate nobody shows them.

### 2. The market gap

| | Banks and money transfer apps | Crypto wallets and exchanges | **Landed** |
|---|---|---|---|
| Shows what arrives, in local currency, **before** sending | Partly; the rate margin is hidden | No | **Yes, from live order books** |
| Compares every local cash-out venue for you | No | No | **Yes, ranked by what you get, with trust score** |
| Receiver needs no app, no wallet, no gas token | Needs an account or an agent | Needs a wallet and gas | **Yes, a link** |
| Total cost on $200 | 6.36% on average (about $12.70) | Gas, plus the user does the research | **Spread + one exchange fee** (below) |

**Measured on the live app** (Indodax, 25 USDC, screenshot `docs/screenshots/home.png`):
- bank withdrawal fee Rp 10.000 (about $0.54);
- spread 0.015%;
- Solana network fee: 5,000 lamports per transaction (funding and claiming).

**Live check, $200 to Indonesia** (15 Dec 2026, 20:20 UTC; run it yourself):
`curl -s "https://landed.adoranto737.workers.dev/api/quote?fiat=IDR&amount=200"`

| | Rupiah |
|---|---|
| CoinGecko market reference (`referenceRate` 18,397.39 × 200) | 3,679,478 |
| Indodax net after its Rp 10.000 bank withdrawal fee | **3,680,000** |

The family gets about the full market value, against a 6.36% average loss (about Rp 234,000 on $200) through
traditional channels. The receiver saw the exact figure before the sender paid. Rates move, so re-running gives
different figures.
The exchange's withdrawal fee and its rate are the parts Landed cannot remove, so it shows them instead.

### 3. CoinGecko is the core, not a widget: proof in code

Remove CoinGecko and Landed has no product: the "what lands" number cannot be computed.

| Feature | CoinGecko endpoint | Code |
|---|---|---|
| All endpoints, one typed client | 9 endpoints | [`lib/coingecko/api.ts`](lib/coingecko/api.ts) |
| Landed amount per exchange: price, spread, 2% depth | `/coins/{id}/tickers?depth=true` | [`lib/coingecko/api.ts`](lib/coingecko/api.ts), [`lib/domain/quote.ts`](lib/domain/quote.ts) |
| The quote endpoint that combines tickers, `/exchanges`, `/simple/price`, `/exchange_rates` and the on-chain price | 5 endpoints in one request | [`app/api/quote/route.ts`](app/api/quote/route.ts) |
| "Good day to send?" 90-day percentile | `/coins/{id}/market_chart` | [`lib/domain/percentile.ts`](lib/domain/percentile.ts), [`app/api/history/route.ts`](app/api/history/route.ts) |
| Rate at claim time on the receipt | `/coins/{id}/market_chart/range` | [`app/api/rate-at/route.ts`](app/api/rate-at/route.ts) |
| USDC peg warning on Solana | `/onchain/simple/networks/solana/token_price/{mint}` | [`lib/domain/peg.ts`](lib/domain/peg.ts) |
| Pay with any token: on-chain price and swap markup | `/onchain/networks/solana/tokens/{mint}`, `/simple/price` | [`lib/domain/swap.ts`](lib/domain/swap.ts), [`app/api/swap-quote/route.ts`](app/api/swap-quote/route.ts) |
| Token safety: honeypot, mint/freeze authority, holders | `/onchain/networks/solana/tokens/{mint}/info` | [`app/api/swap-quote/route.ts`](app/api/swap-quote/route.ts) |
| Rate alerts | `/coins/{id}/market_chart` | [`lib/domain/alerts.ts`](lib/domain/alerts.ts) |
| Live value inside a Solana Blink | tickers + `/simple/price` | [`app/api/actions/pay/route.ts`](app/api/actions/pay/route.ts) |

**Production-grade integration** ([`lib/coingecko/client.ts`](lib/coingecko/client.ts)):
- server-side only, so the key never reaches the browser;
- TTL cache per endpoint;
- duplicate in-flight requests merged;
- 429 and 5xx retried, honouring `retry-after`;
- stale data served, labelled with its age, if CoinGecko is down;
- a provenance record on every response, shown to users as "Where these numbers come from".

### 4. Solana integration: proof in code

| What | Code |
|---|---|
| Claim link: fund, claim and cancel transactions, SPL Memo with the quote | [`lib/solana/claimLink.ts`](lib/solana/claimLink.ts), [`lib/domain/memo.ts`](lib/domain/memo.ts) |
| Pay a request (creates the recipient's USDC account if needed) | [`lib/solana/pay.ts`](lib/solana/pay.ts) |
| Solana Action / Blink | [`app/api/actions/pay/route.ts`](app/api/actions/pay/route.ts), [`app/actions.json/route.ts`](app/actions.json/route.ts) |
| Jupiter swap, simulated before signing | [`lib/jupiter.ts`](lib/jupiter.ts), [`app/api/swap-tx/route.ts`](app/api/swap-tx/route.ts) |
| Link key kept in the URL fragment, never sent to a server | [`lib/solana/secret.ts`](lib/solana/secret.ts) |

### 5. Execution: proof it works

- **40 unit and on-chain tests** (`pnpm test`) and **6 end-to-end flows** through the real UI against a local Solana
  validator (`pnpm test:e2e`, [`test/e2e/links.spec.ts`](test/e2e/links.spec.ts)). They cover fund, claim into a fresh
  wallet, cancel, pay a request, pay through the Blink exactly as a Blink client does, and the Indonesian claim page.
- Live at https://landed.adoranto737.workers.dev (Solana devnet; exchange rates are live mainnet CoinGecko data).
- Built from scratch inside the hackathon window: the first commit is dated 9 Dec 2026 (`git log --reverse`).
- Typecheck and lint are clean.

### 6. Design and demo

- One drawn look across the site. Works with reduced motion, the keyboard and JavaScript off.
- The demo film tells a real story (a worker in Singapore, his sister in Jakarta) around **real footage of the live site**,
  not mockups ([The demo film](#the-demo-film)).

## The problem

A worker abroad sends about $200 home each month. Banks and transfer agents build their margin into the exchange rate, so
the sender never knows what will arrive. Sending stablecoins is cheap, but the family then has to know where to cash out,
on which network, and at what rate. Landed answers those three questions before any money moves.

## What it does

- **Live landed amount.** For an amount and a currency, Landed reads the USDC/local-currency market at each exchange in
  that country:
  - it takes the last price;
  - it subtracts half the bid–ask spread when the exchange reports one, and says so when it doesn't;
  - it subtracts the bank withdrawal fee where the exchange publishes it;
  - it warns when the amount is above the order-book depth or below a minimum order or withdrawal.
- **Every exchange compared.** Venues are ranked by rate. Each one shows:
  - its CoinGecko trust score;
  - its 2% depth;
  - how far it is from the market average;
  - whether we have confirmed it accepts USDC on Solana ("Reachable") or can only show its rate ("Rate only").
- **"Is today a good day to send?"** Today's rate is placed as a percentile of the last 90 days, with a sparkline.
- **Peg check.** USDC's on-chain price on Solana is compared with its aggregate price. If it has drifted, the sender is
  warned and must confirm before sending.
- **Cost in your own currency.** The sender picks the currency they earn in (HKD, SGD, MYR, SAR, AED…). The quote shows
  what the transfer costs them in it.
- **Send as a link.** The sender connects a Solana wallet (Phantom, Solflare or any Wallet Standard wallet) and signs one
  transaction. It funds a fresh keypair with:
  - the USDC;
  - just enough SOL to pay the claim fee and open the recipient's token account;
  - a memo recording the quoted rate, venue, amount and time.

  The secret is in the link's `#fragment`, which browsers never send to a server.
- **"They get exactly."** Instead of typing dollars, the sender types what should arrive ("500.000 rupiah"). Landed
  works out the dollars from the live rate and the exchange's bank fee, rounded up so the recipient is never short.
- **Ask for money (requests).** The other direction: the person at home says what they need in their own money, pastes
  their exchange deposit address once, and gets a link. Whoever opens it sees what they will get today and pays in
  **one transaction, straight to that address**. No link to claim, nothing to cancel. The request holds no money and no
  secret.
- **The request page watches for the money.** While it is open it checks the deposit address and says when the
  payment arrives.
- **The claim page speaks Indonesian.** It is the one page a person with no crypto background lands on from a chat
  message, so it switches to Bahasa Indonesia when their phone is set to it, with a switch at the top.
- **Every request is a Solana Blink.** The same request is served as a Solana Action, so it can be paid from a wallet
  or anywhere Blinks unfurl. Its description carries the live CoinGecko value ("about Rp 490.521 at Indodax today").
- **Pay with any token.** Senders who hold SOL, USDT, JUP, BONK, WIF, PYTH or any other Solana token can pay with it.
  Jupiter quotes a swap that delivers exactly the USDC needed. Before the wallet opens, Landed shows:
  - how much of the token it takes, and the most it can take with 0.5% slippage;
  - how that compares with CoinGecko's market price for the token (the swap's real markup);
  - CoinGecko's on-chain safety checks: honeypot flag, mint and freeze authority, GeckoTerminal score, and how much the
    top 10 holders own. A token flagged as a honeypot is refused.

  The swap is simulated first, then signed, then the link is funded as usual. Swaps run on mainnet only; on the test
  network the live mainnet quote and checks are shown with the button disabled.
- **Rate alerts.** "Not a good day? Get told when it is." The sender picks a target rate and sees on how many of the last
  90 days it was reached. Landed checks alerts every minute while any Landed page is open and shows a banner (and a
  notification, where the browser allows one).
- **Share.** WhatsApp, Telegram, copy, or a QR code. The link unfurls as a "You've been sent money" card.
- **Claim.** The recipient sees the amount in rupiah, updated live every 15 seconds: when the exchange last traded, and
  how the rate has moved since the link was sent. Then step-by-step instructions for finding their Indodax Solana deposit
  address. Landed checks the pasted address on-chain: it can be a USDC token account, or a wallet with or without one. The
  claim sweeps the USDC to it. All leftover SOL and rent go back to the sender.
- **Cancel.** "My links" lists the sender's links with live on-chain status and monthly totals. Any unclaimed link can be
  cancelled, and the USDC returns to the wallet that funded it.
- **Receipt.** Each link's receipt compares:
  - the rate written into the transaction;
  - the market rate when it was sent;
  - the market rate when it was claimed;
  - the exchange's rate right now.
- **Installable.** Landed can be added to a phone's home screen and opens full screen, like an app.
- **Provenance.** Every screen has "Where these numbers come from". It lists each CoinGecko endpoint behind the numbers,
  with the time fetched and the cache age.

First sendable route: **USDC → Indonesian rupiah via Indodax**. Indodax
[accepts USDC on Solana](https://blog.indodax.com/id_ID/penambahan-jaringan-solana-untuk-koin-usdc/) and publishes its
[fees](https://help.indodax.com/hc/id/articles/4416646599705-Rincian-Biaya-Transaksi-di-INDODAX). India (INR), Turkey
(TRY) and Brazil (BRL) show live rates across their exchanges. They are marked "rates only" until an exchange there is
confirmed to accept USDC on Solana. Landed never guesses a deposit network.

## How CoinGecko API is used

All CoinGecko calls run on the server, so the API key never reaches the browser. Each call goes through a small client
that caches by TTL, merges duplicate in-flight requests, retries 429 and 5xx responses honouring `retry-after`, and falls
back to stale data if CoinGecko is down. Every response carries a provenance record.

| What you see | Endpoint |
|---|---|
| Landed amount: last price, bid–ask spread, 2% depth, stale/anomaly flags, trade link | `/coins/{id}/tickers?exchange_ids=…&depth=true` |
| Exchange trust score and name | `/exchanges` |
| Market average for the outlier check and the "vs market" figure | `/simple/price` |
| Cost in the sender's own currency | `/exchange_rates` |
| "Good day to send?" percentile and sparkline | `/coins/{id}/market_chart` |
| Rate when sent and when claimed, on the receipt | `/coins/{id}/market_chart/range` |
| USDC peg on Solana | `/onchain/simple/networks/solana/token_price/{mint}` |
| Live claim value (refreshed every 15 s, with the exchange's last trade time) | `/coins/{id}/tickers` |
| Rate alerts: how often a target was reached in 90 days | `/coins/{id}/market_chart` |
| Paying with another token: name, decimals, on-chain price | `/onchain/networks/solana/tokens/{mint}` |
| Paying with another token: the swap's markup over market price | `/simple/price` (the token's CoinGecko id) |
| Token safety: honeypot, mint/freeze authority, score, holder spread | `/onchain/networks/solana/tokens/{mint}/info` |
| "They get exactly" and requests: dollars needed for a local amount | `/coins/{id}/tickers` (rate) and the exchange's published bank fee |
| The value shown inside a Blink ("about Rp 490.521 at Indodax today") | `/coins/{id}/tickers`, `/simple/price` |

Exchange rates are always live mainnet market data, including in devnet mode.

## How Solana is used

- `@solana/kit` 8 with the Kit plugin client and Wallet Standard wallets (`@solana/kit-plugin-wallet`).
- **Fund:** one v0 transaction, signed by the sender's wallet. It contains:
  - create the link's USDC account;
  - `transferChecked` the USDC;
  - transfer the SOL for fees;
  - an SPL Memo `landed:1|IDR|rate|venue|USDC|amount|time`.
- **Pay with another token:** Jupiter's Swap API (`lite-api.jup.ag/swap/v1`, `swapMode=ExactOut`, output always mainnet
  USDC) builds the swap. Landed simulates it, the wallet signs it, and Landed waits for confirmation within Jupiter's
  `lastValidBlockHeight` before asking the wallet to fund the link. If funding fails after the swap, the sender keeps
  the USDC and can retry.
- **Pay a request:** one v0 transaction from the payer's wallet: create the recipient's USDC account if they have never
  held USDC (the payer covers that rent), `transferChecked` the USDC, and the same quote memo. It pays a wallet or an
  exchange's token account, whichever the recipient pasted, and refuses to pay the payer's own wallet.
- **Solana Action (Blink):** `GET /api/actions/pay` describes a request; `POST` returns the unsigned transfer for the
  payer's wallet to sign. `/actions.json` maps `/pay` links to it. The server only builds the transaction: it never
  holds a key. The end-to-end suite does what a Blink client does: posts an account, signs what comes back, sends it to
  the local validator and checks the balances.
- **Claim / cancel:** one transaction, signed by the link key in the browser, built without compute-budget instructions so
  the fee is exactly 5,000 lamports. It contains:
  - create the destination's USDC account if needed (the link pays);
  - `transferChecked` everything;
  - close the link's USDC account;
  - send all remaining SOL to the sender.

  The link ends at zero lamports.
- **Safety:**
  - Rent is read from the cluster, not hard-coded.
  - The refund always goes to the funding transaction's fee payer. That is the link's very first transaction, read from its
    full signature history, so dust sent to a link later can't redirect it.
  - Cancel refunds to the sender address stored on the sender's device.
  - A link without a valid Landed memo is refused.
  - Claim and cancel transactions are simulated before they are sent; the wallet shows its own preview of the funding transaction.

## Run it locally

You need Node.js 22+ and pnpm.

```bash
git clone https://github.com/LSUDOKO/landed && cd landed
pnpm install
cp .env.example .env.local   # add your CoinGecko key; never commit it
pnpm dev                     # http://localhost:3000
```

The app runs without a CoinGecko key on the public API. The public API is rate-limited, and the on-chain peg check needs
a key.

### Try a full send and claim on devnet (no real money)

1. Keep `NEXT_PUBLIC_SOLANA_NETWORK=devnet`.
2. In Phantom or Solflare, switch to Devnet. Get devnet SOL from [faucet.solana.com](https://faucet.solana.com).
3. Get free devnet USDC from [faucet.circle.com](https://faucet.circle.com) (choose Solana Devnet).
4. Open `/send`, connect, and create a link for, say, 2 USDC.
5. Open the link in another browser or a private window. Paste any devnet wallet address and claim.
6. Back in "My links", the link shows as claimed. Create another one and cancel it to see the refund.

## Deploy (Cloudflare Workers)

Landed runs on Cloudflare Workers through the [OpenNext adapter](https://opennext.js.org/cloudflare).

```bash
npx wrangler login
npx wrangler secret put COINGECKO_API_KEY          # server-only
npx wrangler secret put SOLANA_RPC_URL             # server-only RPC for the Blink endpoint (see below)
# NEXT_PUBLIC_* values are baked into the browser bundle at build time:
NEXT_PUBLIC_SOLANA_NETWORK=devnet NEXT_PUBLIC_SOLANA_RPC_URL=<devnet RPC> pnpm cf:deploy
```

The Blink endpoint builds its transaction on the server, and public Solana RPCs refuse requests from cloud hosts (403).
So production needs `SOLANA_RPC_URL`: an RPC for the same network that accepts server calls, for example a Helius URL.
It is a secret and never reaches the browser. Without it the pages still work; only paying from a Blink client fails.

`wrangler.jsonc` holds the public settings (`NEXT_PUBLIC_SOLANA_NETWORK`, `COINGECKO_API_PLAN`). `pnpm cf:preview` runs
the built Worker locally in workerd. The app refuses to pair a devnet build with a mainnet RPC URL, or the reverse.

## Tests

```bash
pnpm typecheck && pnpm lint
pnpm test       # unit and LiteSVM tests: quote maths, target amounts, memo, alerts, swap markup, token safety, link and pay transactions
pnpm test:e2e   # Playwright against a real solana-test-validator (needs the Solana CLI)
```

The end-to-end suite starts a local validator with a USDC mint. It drives the real UI to:

- claim a link into a wallet that has no token account;
- prove that dust sent to a link can't redirect the refund;
- cancel a link from "My links".
- pay a request through the Solana Action and read the receipt back from the chain;
- open a claim link on an Indonesian phone and switch it back to English;
- turn a rupiah amount into a request link and open it as a payer.

`node scripts/check-ui.mjs [url]` is a separate front-end check: every page at four screen sizes (no errors, no
sideways scroll, no missing images, nothing left invisible), the navigation, the live quote, the phone menu, reduced
motion, the keyboard and JavaScript off.

CI runs both suites on every push.

## Limits

- Selling USDC for rupiah happens at the recipient's exchange account, which needs KYC there.
- A claim link works like cash: anyone with the link can claim it. Share it only with the recipient.
- Swaps run on mainnet only. They were verified by simulating real mainnet swaps (JUP and SOL into USDC) for wallets
  that hold those tokens; no swap has been executed by these tests.
- The Blink endpoint follows the Solana Actions spec and is tested by signing and sending its transaction on a local
  validator. It has not been opened in a Blink client (dial.to or a wallet) yet.
- A request link is not secret and is not tied to a person: anyone who has it can pay it, and the payer should check
  the address with the person who asked. A paid request cannot be undone.
- Only the claim page is translated. The rest of the site, and error messages that come from the Solana library or
  an exchange warning, are in English.
- Rate alerts are checked only while a Landed page is open. Background alerts need a delivery channel (Telegram bot or
  web push), which is not set up.
- "My links" is stored in the sender's browser. On an iPhone, the home-screen app and Safari keep separate lists. Clearing site data loses the ability to cancel from that device. The
  money stays claimable by the link.

## Design

Black, white and one brush. The hero is a black-and-white street on a slow shutter with brush ribbons in the corners,
and every control is a pane of glass in front of it. Motion is done with [Motion](https://motion.dev): the wordmark and
ribbons are revealed along their own strokes, the hero moves against the scroll, and sections settle in as they arrive.
Visitors who ask for reduced motion get the finished frame.

All the pictures (the plate, the ribbons, the wordmark, the icon, the card drawings) are drawn in code, not generated:
sources and how to redraw them are in [`art/`](art/README.md). `scripts/brand-assets.mjs` rebuilds the icons and the
link-preview cards from them. Headings are set in Covered By Your Grace; partner logos are the owners' own marks.

### The demo film

The film is made from code and real footage, with nothing mocked. The drawn story (`film/story/src/canvas-core/story.ts`, an anidoodle project) is one canvas function
per shot, in the site's own brush look, rendered frame by frame. The product shots are screen recordings of the live
site (`film/record-live.mjs`) and of the e2e flows (`playwright.video.config.ts`). The narration is generated offline
with Piper (`film/vo/tts.sh`), and `film/assemble.sh` cuts it all together with captions.

## Attribution

Market data by [CoinGecko API](https://www.coingecko.com/en/api).

## License

MIT
