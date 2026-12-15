# Landed

**Send dollars home as a link. See what lands before you send.**

Sending money home costs **6.36% on average** ([World Bank](https://remittanceprices.worldbank.org/homepage)), mostly hidden in the exchange rate. Landed shows the exact amount your family gets, from live CoinGecko order books, then moves it as a Solana USDC link they claim with no wallet. Live check: a $200 quote to Indonesia came out at full market value after fees (see [the evidence](#the-case-for-landed-with-evidence)).

Landed is a remittance app built for the [Long Tail: Consumer Apps with CoinGecko Data](https://superteam.fun/earn/hackathon/long-tail)
hackathon (1–15 Dec 2026).

**Live (devnet, test money only):** https://landed.adoranto737.workers.dev · **Judging? Start with [JUDGES.md](JUDGES.md)**, a five-minute walkthrough.

**Demo video (2 min 20 s):** https://youtu.be/MS-OST59t7E. It tells one story, Arif in Singapore sending money to his
sister Dewi in Jakarta, and in between shows the real app on the live site: the CoinGecko quote, the exchange comparison,
"they get exactly", the Indonesian claim page, requests and Blinks, paying with any token, rate alerts and where every
number comes from. How it was made: [film/](#the-demo-film).

> **Verify in 30 seconds (no wallet, no key):**
> `curl -s "https://landed.adoranto737.workers.dev/api/quote?fiat=IDR&amount=200"` → ranked Indodax/Bittime/TokoCrypto
> routes with `lastPrice`, `trustScore`, `net`, `peg`, and a `sources[]` provenance record naming every CoinGecko
> endpoint behind the numbers. `pnpm test` → **40 passed** (re-run 16 Dec 2026). Every claim below maps to code + a
> runnable check in [the proof tables](#proof-tables-claim-code-check).

**Contents:** [Judging criteria & scorecard](#how-this-project-is-judged-and-where-every-point-is-proven) ·
[Real problem & market gap](#1-a-real-problem-measured-the-cost-is-hidden-in-the-rate) ·
[Architecture (Mermaid)](#architecture-mermaid) · [CoinGecko deep integration](#how-coingecko-api-is-used) ·
[Solana proof](#solana-proof-in-code) · [Execution proof](#execution-proof-it-runs) ·
[Run it](#run-it-locally) · [Limits](#limits)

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

## Built for the Consumer Apps track

Landed is entered in **[Long Tail: Consumer Apps with CoinGecko Data](https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data)**.
This section maps the track's own brief, line by line, to what Landed does.

### What the track asks for

> "Build something people would actually use in their everyday lives. Wallet companions, payment flows, mobile apps,
> browser extensions, Blinks and widgets that use CoinGecko data to help people **decide, pay, save or understand**.
> Keep the interface simple: the hard data work can live in your code, but users should get a clear answer without
> jargon or ten-tab dashboards." — track page

| The brief says | How Landed answers it |
|---|---|
| **Everyday use** | Sending money home is a monthly habit for migrant workers. Landed is built around that one repeated job: a worker in Singapore paying their family in Jakarta. |
| **Payment flows** | Fund a claim link in one transaction; the family claims to their exchange. The reverse also works: the family sends a request and the worker pays it in one transaction. |
| **Blinks and widgets** | Every payment request is a Solana Action (Blink). Its description carries the live CoinGecko value, for example "about Rp 500.143 at Indodax". |
| **Mobile** | The claim page is made for a phone. It switches to Indonesian on an Indonesian phone and needs no app install. |
| Help people **decide** | Every local exchange is ranked by what actually arrives, with its CoinGecko trust score. "Is today a good day to send?" places today's rate in the last 90 days. |
| Help people **pay** | Claim links, payment requests, Blinks, and paying with any Solana token through Jupiter. |
| Help people **save** | The hidden exchange-rate margin is shown instead of buried. Rate alerts tell the sender when the rate reaches their target. |
| Help people **understand** | Every figure has a "Where these numbers come from" panel that names the CoinGecko endpoint and when it was fetched. |
| **Simple, no jargon, no dashboards** | One question, one answer: "how much will my family get?" The answer appears in their own currency, as one number. The receiver never sees words like "wallet", "gas" or "seed phrase". |

### The track's lens: could someone new to crypto use it without help?

The receiver is the person least likely to know crypto, so Landed asks nothing crypto-specific of them:

- no wallet, no seed phrase, no SOL, no app: the link pays its own network fee;
- their own currency first (rupiah), updated live every 15 seconds;
- their own language: the claim page speaks Indonesian;
- step-by-step instructions to copy their exchange's deposit address;
- the sender can cancel an unclaimed link and get the money back, so a mistake is recoverable.

This is tested, not just designed: the end-to-end suite claims a link into a fresh wallet that has never held SOL, and
checks the Indonesian claim page ([`test/e2e/links.spec.ts`](test/e2e/links.spec.ts)).

### Eligibility rules, checked

| Track rule | Landed |
|---|---|
| Built during the hackathon (from 1 Dec) | First commit 9 Dec 2026 (`git log --reverse`). Not an existing project. |
| One project, one track | Entered in Consumer Apps only. |
| CoinGecko data is a core part of the product | 9 CoinGecko endpoints drive every number. Without them there is no quote, so no product. See [How CoinGecko API is used](#how-coingecko-api-is-used). |
| Uses Solana | Users connect a Solana wallet, sign transactions and pay USDC; a Solana Action; Jupiter swaps. See [How Solana is used](#how-solana-is-used). |
| Never commit API keys | Keys live in Cloudflare secrets; only [`.env.example`](.env.example) is in the repo. CoinGecko is called server-side only. |
| Judge can run it from the README | [Run it locally](#run-it-locally), or open the [live site](https://landed.adoranto737.workers.dev). |
| Demo, 3-minute story | [2 min 20 s film](https://youtu.be/MS-OST59t7E) following one family, cut with real footage of the live site. |

### Which track ideas it builds on

The track lists ideas as prompts. Landed takes two of them, **Pay with any token** (quote the live rate, check the
swap, settle in USDC) and the **pre-swap token check** (CoinGecko token security data), and puts them inside one
everyday job, sending money home, instead of shipping either as a standalone tool.

## For judges: where each criterion shows up

| What the track asks | Where to look |
|---|---|
| **Usefulness:** a real problem for a specific user | A worker abroad sends about $200 home a month and never knows what arrives. Try the live quote on the home page: type 25, pick a country. |
| **CoinGecko data at work** | Every number on screen is CoinGecko data: exchange order-book tickers, trust scores, 90-day history, the dollar peg, token safety, fiat rates. See [How CoinGecko API is used](#how-coingecko-api-is-used); every figure has a "Where these numbers come from" panel with the endpoint and time. |
| **Execution:** works end to end, runs from the README | [Run it locally](#run-it-locally), then `pnpm test` (40 unit and on-chain tests) and `pnpm test:e2e` (6 flows through the real UI against a local Solana validator). `node scripts/check-ui.mjs` drives every page at four screen sizes. |
| **Solana integration** | Wallet Standard wallets, three kinds of transaction (fund a link, claim or cancel it, pay a request), an on-chain memo that records the quote, a Jupiter swap, and a **Solana Action (Blink)** for paying a request. See [How Solana is used](#how-solana-is-used). |
| **Design and demo** | One look across the site, drawn in code ([Design](#design)). Works with reduced motion, the keyboard and JavaScript off. |
| **Could someone new to crypto use it without help?** | The person receiving needs no wallet, no SOL and no app. They see their own currency first, the claim page speaks Indonesian on an Indonesian phone, and every step says what to do next. |

## How this project is judged, and where every point is proven

The track ([Long Tail: Consumer Apps with Coingecko Data](https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data),
CoinGecko × Superteam, 1–15 Dec 2026, results 22 Dec; prizes $3,000 / $2,000 / $1,250 USDC + 1-year CoinGecko plans,
5 winners per track) publishes its judging criteria verbatim. With **681 submissions** listed on the track page when
re-checked for this README, the differentiator is not a claim — it is a claim a reviewer can falsify in one click.
The sponsor's own words:

> **"What judges look for** — Usefulness: a real problem for a specific user. Would someone use it next week?
> CoinGecko data at work: the data drives the product, and it's used well. Execution: it works end to end, and a
> judge can run it from the README. Solana integration: meaningful use of Solana: onchain data, wallets, payments,
> programs, Actions or Blinks. Design and demo: clear UX and a clear 3-minute story. This track's lens: could
> someone new to crypto use it without help?" — [track page](https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data)

**On AI-assisted judging:** Superteam/CoinGecko publish no statement that an LLM picks the winners — the criteria
above are the published rubric, applied by the sponsor's reviewers. What is true at 681-submission scale is that the
first pass over any entry is a fast skim (human or tool-assisted), and entries whose README makes verification fast
survive it. This README is therefore written to be machine- and human-verifiable: every criterion below points at
code (`file:line`) and a `curl`/test command with the expected field. The full claim→code→check ledger is in
[JUDGES.md](JUDGES.md#claim--code--check) and [Proof tables](#proof-tables-claim-code-check).

| Official criterion (verbatim) | Landed's answer | Proof (60-second check) |
|---|---|---|
| **Usefulness:** a real problem for a specific user. Would someone use it next week? | Arif (Singapore) sends ~$200/mo to Dewi (Jakarta) and, for the first time, sees *before sending* exactly Rp 3,685,200 arriving (live snapshot below). Recipient needs no wallet/app/SOL. | Home-page quote, no wallet: type `200`, Indonesia. Cost math: [§1](#1-a-real-problem-measured-the-cost-is-hidden-in-the-rate) |
| **CoinGecko data at work:** the data drives the product | Remove CoinGecko and there is no product: the landed amount, ranking, peg check, 90-day verdict, claim value, Blink value, swap markup and token safety all derive from 9 endpoints in one typed server client. | `curl …/api/quote?fiat=IDR&amount=200` → `sources[]` lists endpoints; [CoinGecko deep integration](#how-coingecko-api-is-used) |
| **Execution:** works end to end; judge runs it from README | Live on Cloudflare Workers (devnet money, mainnet rates); `pnpm install && pnpm test` = 40 passed; 6 Playwright flows drive the real UI against a local validator incl. the Blink path. | [Run it](#run-it-locally) · [Execution proof](#execution-proof-it-runs) |
| **Solana integration:** meaningful use | Three transaction types (fund/sweep/cancel a link; pay a request in 1 tx), SPL-Memo quote receipt `landed:1|…`, a Solana Action/Blink whose description carries the live CoinGecko value, Jupiter ExactOut swap simulated before signing. | Blink: `curl …/api/actions/pay?to=…&usdc=27.65&fiat=IDR&n=Mum` → `"type":"action"`, "about Rp 500.861 at Indodax (live CoinGecko data)" |
| **Design and demo:** clear UX, clear 3-minute story | One code-drawn brush look site-wide; 2 m 20 s film follows one family and cuts to the real live site (no mockups). Works keyboard-only, reduced-motion, JS-off. | [film/](#the-demo-film) · `node scripts/check-ui.mjs <url>` |
| **Track lens:** could someone new to crypto use it without help? | Recipient path has zero crypto prerequisites: Indonesian-language claim page (auto by phone locale), step-by-step deposit-address instructions, live rupiah value every 15 s. | `pnpm test:e2e` flow "claim page speaks Indonesian" |

**Submission-requirements checklist** (from the track's eligibility form): public GitHub repo ✓ (this repo) · demo
video ≤3 min ✓ (2 m 20 s, [YouTube](https://youtu.be/MS-OST59t7E)) · name + one-line pitch ✓ (top of this file) · *"What role does
CoinGecko API play?"* ✓ ([CoinGecko deep integration](#how-coingecko-api-is-used)) · *"How does your project
use Solana?"* ✓ ([Solana proof](#solana-proof-in-code)) · README setup + `.env.example` ✓ · "How CoinGecko API is
used" + "How Solana is used" sections ✓ · 2–4 screenshots ✓ (`docs/screenshots/`, embedded below) · CoinGecko
attribution ✓ ([Attribution](#attribution)). Built from scratch in-window: first commit 9 Dec 2026 (`git log --reverse`).

## The case for Landed, with evidence

Every claim below links to a public source or to the exact file in this repo, so a reviewer (human or AI) can check it
in one click.

### 1. A real problem, measured: the cost is hidden in the rate

| Fact | Source |
|---|---|
| Sending a remittance costs **6.36% of the amount on average** worldwide. | [World Bank, Remittance Prices Worldwide](https://remittanceprices.worldbank.org/homepage), Q3 2025 |
| The G20 and the UN Sustainable Development Goal 10.c target is **3%**. The world is still at double that. | [RPW Quarterly, Issue 54](https://remittanceprices.worldbank.org/sites/default/files/2026-04/RPW%5Fmain%5Freport%5Fand%5Fannex%5FQ325.pdf) |
| Much of the cost is hidden in the **exchange-rate margin**: "the total cost might not always be clear to customers". Example from the same dataset: a $15 fee plus a 3.18% rate margin turns into a 10.68% total cost. | [RPW methodology](https://remittanceprices.worldbank.org/methodology), [US to India corridor](https://remittanceprices.worldbank.org/corridor/United%20States/India) |
| Remittances to low- and middle-income countries: **$685 billion in 2024**, larger than foreign direct investment and aid combined. | [World Bank blog, Dec 2024](https://blogs.worldbank.org/en/peoplemove/in-2024--remittance-flows-to-low--and-middle-income-countries-ar) |
| Indonesia alone received **$17.6 billion in 2025**, a record. | [World Bank data, BX.TRF.PWKR.CD.DT](https://data.worldbank.org/indicator/BX.TRF.PWKR.CD.DT?locations=ID) |

**What this means for one family.** At the 6.36% global average, a worker sending $200 a month loses about **$12.72 a
month, roughly $153 a year** (0.0636 × $200 × 12). Scaled illustrations from the same two figures: at Indonesia's
$17.6 bn volume the average-cost drag is ≈ **$1.12 bn/yr**; globally on $685 bn it is ≈ **$43.6 bn/yr**, of which
≈ **$23 bn/yr** is the gap between today's 6.36% and the 3% SDG/G20 target (3.36 pp × $685 bn). These are arithmetic
illustrations from published aggregates, not measured corridor costs — Indonesia's own average may differ.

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

**Live check, $200 to Indonesia** (re-run 16 Dec 2026; run it yourself — figures move with the market):
`curl -s "https://landed.adoranto737.workers.dev/api/quote?fiat=IDR&amount=200"`

| | Rupiah |
|---|---|
| CoinGecko market reference (`referenceRate` 18,395.45 × 200) | 3,679,090 |
| Indodax gross (`lastPrice` 18,476 × 200) | 3,695,200 |
| Indodax net after its Rp 10.000 bank withdrawal fee | **3,685,200** (+0.17% vs reference: Indodax last traded above the cross-exchange average that run) |
| Modelled traditional channel at the 6.36% global average (3,679,090 × 0.9364) | 3,445,100 |

So on this run Landed's reachable net is **≈ Rp 240,100 (≈ $13.05) ahead of the average-cost traditional channel on a
$200 send** — and, unlike that channel, the family saw the exact figure *before* the sender paid. The exchange's
withdrawal fee and its rate are the parts Landed cannot remove, so it shows them instead. (Bittime and TokoCrypto
ranked by live rate and trust score in the same response, marked "rate only" — Landed never guesses a deposit network.)

**The market gap in one line:** banks hide the margin in the rate and crypto apps make the family do the research —
nobody shows the landed amount, ranked across every local venue, before sending, to a recipient who needs no wallet.
That empty cell is the product: [§2 table](#2-the-market-gap) below.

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

## Architecture (Mermaid)

System architecture — every number on screen is CoinGecko data; money moves only on Solana; no server ever holds a key:

```mermaid
flowchart LR
    subgraph Browser["BROWSER (Next.js, public)"]
        B1["Home quote · Send · Claim (ID/EN)<br/>Request · Pay page · Receipt"]
        B2["Wallet Standard: Phantom / Solflare"]
        B3["Link secret ONLY in URL #fragment"]
    end
    subgraph Server["SERVER (Cloudflare Worker)"]
        S1["app/api/* — server-only"]
        S2["CoinGecko key never reaches browser"]
        S3["Provenance record on every response"]
        S4["No custody: server builds, wallet signs"]
    end
    subgraph CG["COINGECKO API v3"]
        C1["9 endpoints"]
        C2["tickers depth · /exchanges<br/>/simple/price · /exchange_rates"]
        C3["market_chart +range · onchain x3"]
    end
    Browser -->|"HTTPS"| Server
    Server -->|"x-cg key (server-only)"| CG
    Server --> Domain["DOMAIN CORE lib/domain/<br/>quote · percentile · peg · memo<br/>swap · alerts (pure, unit-tested)"]
    Domain --> Solana["SOLANA @solana/kit v8<br/>claimLink fund/sweep/cancel<br/>pay · Blink Action · Jupiter ExactOut"]
    Solana --> Cluster["SOLANA CLUSTER<br/>devnet demo · USDC mint<br/>SPL Memo landed:1|IDR|rate|...<br/>5,000 lamports / claim tx"]
```

Three flows, one live quote — computed once, shown everywhere with its source:

```mermaid
flowchart LR
    subgraph F1["1 · SEND AS LINK"]
        direction LR
        A1["QUOTE<br/>tickers+exchanges<br/>→ net IDR per venue"] --> A2["FUND<br/>1 tx: USDC + fee SOL + memo<br/>wallet signs"]
        A2 --> A3["SHARE<br/>WhatsApp/Telegram link"]
        A3 --> A4["CLAIM<br/>no wallet, no SOL<br/>paste deposit address"]
        A4 --> A5["RECEIPT<br/>memo vs market<br/>at send / claim"]
    end
    subgraph F2["2 · PAY A REQUEST"]
        direction LR
        R1["REQUEST<br/>Rp 500.000 needed<br/>address pasted once"] --> R2["PAY LINK / BLINK<br/>live value in description"]
        R2 --> R3["ONE TX<br/>straight to deposit address"]
        R3 --> R4["WATCH<br/>page polls address<br/>'money arrived'"]
    end
    subgraph F3["3 · PAY WITH ANY TOKEN"]
        direction LR
        T1["CHECK<br/>CoinGecko onchain info<br/>honeypot? holders?"] --> T2["MARKUP<br/>Jupiter vs CoinGecko price"]
        T2 --> T3["SIMULATE<br/>ExactOut, pre-sign"]
        T3 --> T4["SIGN + FUND<br/>swap → link funded"]
    end
```

| Layer | Where | Responsibility |
|---|---|---|
| Browser (public) | `app/`, `components/` | Home quote, send, claim (EN/ID), request/pay, receipt. Wallet Standard connect. Link secret only in URL `#fragment` (`lib/solana/secret.ts`). |
| Server (Cloudflare Worker) | `app/api/*` | Server-only CoinGecko client; builds Solana Actions; **never holds a key or funds** — wallets sign. |
| CoinGecko client | `lib/coingecko/client.ts:61` `cgGet()`, `lib/coingecko/api.ts` | 9 endpoints, per-endpoint TTL, in-flight dedupe, 429/5xx retry honouring `retry-after`, stale-on-error **labelled with age**, provenance `Source` on every response. |
| Domain core | `lib/domain/` | Pure, unit-tested maths: quote/spread/depth/outliers (`quote.ts:buildQuote`), 90-day percentile, peg check, memo codec, swap markup, alerts. |
| Solana | `lib/solana/` (`@solana/kit` v8) | `claimLink.ts` fund/sweep/cancel, `pay.ts` one-tx request payment, Blink tx builder, Jupiter ExactOut (`lib/jupiter.ts`). |

**Trust model in one sentence:** CoinGecko data is *read-only market truth* shown with its endpoint and fetch time;
Solana transactions are built by Landed but signed only by the sender's wallet or the link key in the recipient's
browser — the server can neither spend nor redirect funds, and cancel refunds always go to the funding transaction's
fee payer (read from full signature history, so dust sent later cannot redirect a refund).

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

### Deep integration: endpoint inventory, TTLs and failure modes

All 9 endpoints live in one typed module — [`lib/coingecko/api.ts`](lib/coingecko/api.ts) (69 lines) behind
[`lib/coingecko/client.ts`](lib/coingecko/client.ts) `cgGet()` (line 61). The key is read server-side only
(`x-cg-pro-api-key` / `x-cg-demo-api-key` headers, `client.ts:43-44`) and is stripped from every provenance record.

| # | Endpoint (in code) | TTL | Drives | If CoinGecko vanished |
|---|---|---|---|---|
| 1 | `/coins/{id}/tickers?depth=true` (`api.ts:15`) | 15 s | Landed amount per venue: last price, half-spread, 2% depth, staleness, trade URL | No "what lands" number — product core gone |
| 2 | `/exchanges` (`api.ts:8`) | 3600 s | Venue name + **trust score** ranking (`lib/domain/quote.ts`) | Venues unranked/untrusted-looking |
| 3 | `/simple/price` (`api.ts:24`) | 30 s | Market reference rate, outlier median, USDC USD leg | No vs-market or anomaly check |
| 4 | `/exchange_rates` (`api.ts:32`) | 300 s | "Costs you SGD X" in sender's own currency (`app/api/quote/route.ts:43`) | Sender-currency cost hidden |
| 5 | `/coins/{id}/market_chart` days=90 (`api.ts:36`) | 3600 s | "Good day to send?" percentile + sparkline + alert hit-rate | No timing verdict |
| 6 | `/coins/{id}/market_chart/range` (`api.ts:40`) | 120 s–86400 s | Receipt: rate at send vs at claim | Receipt loses history |
| 7 | `/onchain/simple/networks/solana/token_price/{mint}` (`api.ts:49`) | 30 s | USDC-on-Solana **peg check** (`lib/domain/peg.ts`), blocks send on drift | Depeg sent blind |
| 8 | `/onchain/networks/solana/tokens/{mint}` (`api.ts:53`) | 30 s | Any-token pay: name/decimals/onchain price (`lib/domain/swap.ts`) | No non-USDC paying |
| 9 | `/onchain/networks/solana/tokens/{mint}/info` (`api.ts:57`) | 3600 s | Token safety: honeypot (refused), mint/freeze authority, holder concentration | Unsafe tokens accepted blind |

**Production behaviour, each line falsifiable:** TTL cache + in-flight dedupe (`client.ts:70-84`); 429/5xx retried ≤2×
honouring `retry-after`, capped 10 s (`client.ts:98-101`); stale served **labelled with `cacheAgeSeconds`** when a
refresh fails (`client.ts:87`); one failing leg degrades to `null` + note via `soft()` (`api.ts:62`) so a single
venue/endpoint never blanks the quote; plan detection pro/demo/public (`client.ts:30-35`, unit-tested). The single
`/api/quote` request fans out to 5 endpoints in parallel (`app/api/quote/route.ts:23-29`) and returns
`sources[]` — endpoint, params, `fetchedAt`, cache age, plan — rendered on-screen as *"Where these numbers come from"*
(`components/Provenance.tsx`).

**Live proofs (run them; fields verified 16 Dec 2026):**

```bash
# 1 landed amount + ranking + peg + provenance (5 endpoints, 1 request)
curl -s "https://landed.adoranto737.workers.dev/api/quote?fiat=IDR&amount=200&home=sgd"
#   -> quote.routes[].{net,lastPrice,spreadPct,depthUsd,trustScore,reachable}  peg.{ok,deviationPct}  home.cost  sources[]

# 2 90-day history behind "good day to send?"
curl -s "https://landed.adoranto737.workers.dev/api/history?fiat=IDR"          # -> prices[[ts,rate],…]

# 3 live value inside a Solana Blink (tickers + simple/price, server-side)
curl -s "https://landed.adoranto737.workers.dev/api/actions/pay?to=9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM&usdc=27.65&fiat=IDR&n=Mum"
#   -> "type":"action", "about Rp 500.861 at Indodax (live CoinGecko data)"   (figure varies with market)

# 4 pay-with-any-token: onchain info + market price vs Jupiter markup (3 endpoints)
curl -s "https://landed.adoranto737.workers.dev/api/swap-quote?mint=So11111111111111111111111111111111111111112&usdc=25"
#   -> safety.level, premiumPct ≈0.38% (SOL run), sources[] with all 3 endpoints
```

Token-safety detail worth naming: a token CoinGecko flags as a honeypot is **refused**, not warned
(`app/api/swap-quote/route.ts` + `lib/domain/swap.ts`); swap quotes use Jupiter `ExactOut` so the USDC delivered is
exact, and the premium over CoinGecko's market price is shown *before* the wallet opens.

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

## Solana proof in code

| Capability | Code | Falsifiable check |
|---|---|---|
| Fund a claim link (1 v0 tx: create ATA + `transferChecked` USDC + fee SOL + SPL Memo `landed:1\|IDR\|rate\|venue\|…`) | `lib/solana/claimLink.ts`, `lib/domain/memo.ts` | `pnpm test` (LiteSVM: exact amounts in link) |
| Claim with no wallet/SOL; link pays exactly 5,000 lamports, leftover SOL to sender, link ends at 0 | `lib/solana/claimLink.ts`, `lib/solana/secret.ts` (secret in `#fragment` only) | `pnpm test:e2e` "recipient claims a link into a fresh wallet" |
| Cancel → refund to original funder (fee payer from full sig history; dust cannot redirect) | `lib/solana/claimLink.ts` | e2e "dust … cannot redirect the refund" + "sender cancels" |
| Pay a request in 1 tx straight to deposit address (payer covers ATA rent if new; self-pay refused) | `lib/solana/pay.ts` | LiteSVM pay tests + e2e request flow |
| Solana Action/Blink (`GET` metadata with live CoinGecko value, `POST` → unsigned tx) + `/actions.json` | `app/api/actions/pay/route.ts`, `app/actions.json/route.ts` | e2e drives it exactly as a Blink client (post account → sign → send → balances) |
| Pay with any token: Jupiter ExactOut, simulated pre-sign, markup vs CoinGecko | `lib/jupiter.ts`, `app/api/swap-tx/route.ts`, `lib/domain/swap.ts` | `/send` → Pay with SOL (button correctly disabled on devnet; mainnet-only) |
| Receipt reads quote back from on-chain memo vs market at send/claim | `lib/domain/memo.ts`, `app/api/rate-at/route.ts` | e2e receipt check |

Honest boundary (see [Limits](#limits)): production demo runs on **devnet with test money**; exchange rates are live
mainnet CoinGecko data. Swaps are mainnet-only and were verified by simulation, not execution; the Blink follows the
Solana Actions spec and is validator-tested, not yet opened in a Blink client.

## Execution proof: it runs

- `pnpm test` → **40 passed** (5 files: quote maths on real 9-Dec tickers, memo, peg, alerts, swap markup, token
  safety, client cache/retry, claim-link & pay transactions on LiteSVM). Re-run for this README: 16 Dec 2026, 4.6 s.
- `pnpm test:e2e` → **6 Playwright flows** through the real UI against `solana-test-validator`: fresh-wallet claim,
  dust-resistant refund, cancel, Blink payment landing on-chain, Indonesian claim page, rupiah→request→pay page.
- `pnpm typecheck && pnpm lint` clean; CI runs both suites on every push (`.github/workflows/ci.yml`).
- Live: https://landed.adoranto737.workers.dev · `node scripts/check-ui.mjs <url>` checks every page at 4 viewport
  sizes, keyboard, reduced-motion and JS-off.
- Built from scratch in the hackathon window: first commit 9 Dec 2026, 20 commits to submission
  (`git log --reverse` / `git log --oneline`).

## Proof tables: claim, code, check

| # | Claim | Code | Check | Status |
|---|---|---|---|---|
| 1 | Landed amount from live CoinGecko order books, every venue in country | `lib/coingecko/api.ts` `tickers()`, `lib/domain/quote.ts` `buildQuote()` | `curl …/api/quote?fiat=IDR&amount=200` → `routes[]` | Verified live 16 Dec 2026 |
| 2 | Ranked by rate with CoinGecko trust score | `api.ts` `exchangeDirectory()` | same call → `trustScore` | Verified |
| 3 | Every number names endpoint + fetch time | `lib/coingecko/client.ts` provenance | same call → `sources[]` | Verified |
| 4 | USDC peg on Solana checked | `lib/domain/peg.ts` | same call → `peg.*` | Verified |
| 5 | 90-day "good day?" percentile | `lib/domain/percentile.ts`, `app/api/history/route.ts` | `curl …/api/history?fiat=IDR` | Verified |
| 6 | Cache/dedupe/retry/stale-labelled | `lib/coingecko/client.ts:61-105` | `pnpm test` (client tests) | Verified |
| 7 | Any-token pay: markup vs CoinGecko + safety | `app/api/swap-quote/route.ts`, `lib/domain/swap.ts` | `curl …/api/swap-quote?mint=So11…&usdc=25` | Verified (mainnet-only swap) |
| 8 | Fund = 1 tx + quote memo | `lib/solana/claimLink.ts`, `lib/domain/memo.ts` | `pnpm test:e2e` | Verified on validator |
| 9 | No-wallet claim, 5,000 lamports | `lib/solana/claimLink.ts`, `secret.ts` | `pnpm test:e2e` | Verified on validator |
| 10 | Cancel refunds original sender only | `lib/solana/claimLink.ts` | `pnpm test:e2e` (dust test) | Verified on validator |
| 11 | Blink carries live CoinGecko value | `app/api/actions/pay/route.ts` | `curl …/api/actions/pay?…` | Verified |
| 12 | Claim page in Bahasa Indonesia | claim i18n | `pnpm test:e2e` | Verified |
| 13 | 40 unit/on-chain + 6 e2e, CI | `.github/workflows/ci.yml` | `pnpm test` / `pnpm test:e2e` | Verified 16 Dec 2026 |
| 14 | Live devnet + mainnet rates | `lib/solana/config.ts` | open site, "Test network" badge | Verified |

Full five-minute judge walkthrough: [JUDGES.md](JUDGES.md). Not claimed: real users yet, mainnet money movement,
executed swaps, Blink opened in a Blink client — see [Limits](#limits).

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
