# Landed in five minutes: a guide for judges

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
