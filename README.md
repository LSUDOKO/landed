# Landed

**Send money home on Solana. See exactly what lands.**

Landed is a remittance app built for the [Long Tail: Consumer Apps with CoinGecko Data](https://superteam.fun/earn/hackathon/long-tail)
hackathon (1–15 Dec 2026). You send USDC as a claim link. The person you send it to opens the link on any phone, with no
wallet and no app, and sees the amount in their own currency at the **real cash-out rate** of a local exchange they can use.
The rates come from CoinGecko's exchange data.

> **Status:** in development during the hackathon window. Features below are the plan; the checklist at the end shows
> what is built. Live URL: _coming soon_.

## The problem

A worker abroad sends about $200 home each month. Banks and transfer agents hide their exchange-rate markup, so the sender
never knows what will arrive. Sending stablecoins is cheap, but the family doesn't know where to cash out, or at what rate.

## How it works

1. **Quote.** The sender types an amount in their own currency. Landed shows what lands in the recipient's currency at a
   specific local exchange: the live price, minus the bid–ask spread, checked against order-book depth and the exchange's
   trust score.
2. **Send.** The sender signs one Solana transaction. It funds a claim link with USDC and writes the quote's hash in a memo,
   so the promised rate is on-chain.
3. **Claim.** The recipient opens the link on any phone, sees the live value in their currency, and moves the money to their
   exchange deposit address or a wallet with one tap.
4. **Receipt.** Both sides see the rate when the money was sent and the rate when it was claimed.

First supported route: **USDC → Indonesian rupiah (IDR) via Indodax**. Indodax accepts USDC on the Solana network, and
CoinGecko lists its USDC/IDR market. More routes are added only after confirming that the exchange accepts the token on Solana.

## How CoinGecko API is used

Every number on screen comes from a CoinGecko call and is labelled "Data by CoinGecko API". The API key stays on the server
behind a caching proxy.

| Feature | Endpoint |
|---|---|
| Sender's currency to USD | `/exchange_rates` |
| Exchanges in the recipient's country, trust score | `/exchanges`, `/exchanges/{id}` |
| Landed amount: price, spread, 2% depth, stale/anomaly flags, trade link | `/coins/{id}/tickers?exchange_ids=…&depth=true` |
| Reference rate vs local "street" rate | `/simple/price?vs_currencies=…` |
| "Good day to send?" percentile | `/coins/{id}/market_chart` |
| Rate at send time vs claim time | `/coins/{id}/market_chart/range` |
| USDC peg on Solana | `/onchain/simple/networks/solana/token_price/{mint}` |
| Send from any token: balances, safety, liquidity, holders | `/onchain/wallets/{address}/balances`, `/onchain/networks/solana/tokens/{address}/info`, `/onchain/networks/solana/tokens/{address}`, `/onchain/networks/solana/tokens/{address}/top_holders` |
| Live value on the claim page | CoinGecko WebSocket (`CGSimplePrice`) |

## How Solana is used

- Wallet connection (Phantom and other Wallet Standard wallets).
- A claim link: the browser creates a temporary keypair. One signed transaction sends it the USDC plus a little SOL for fees,
  with a memo holding the quote hash. The key lives in the link's `#fragment`, so the server never sees it.
- A sweep transaction from the claim page to an exchange deposit address or a wallet. An unclaimed link can be cancelled.
- Optional: pay with any token, swapped to USDC through Jupiter, with a fair-price check against CoinGecko.

## Run it locally

_Setup steps will be added with the first code commit._ You will need Node.js 22+ and a CoinGecko API key. Copy
`.env.example` to `.env` and fill in your own values. Never commit `.env`.

## Limits

- Cashing out to local currency happens off-chain, at a verified (KYC) exchange account.
- A claim link works like cash: anyone with the link can claim it. Share it privately.

## Build checklist

- [ ] Quote engine for USDC → IDR (Indodax)
- [ ] Claim link: send and sweep on Solana mainnet
- [ ] Peg check and "good day to send" percentile
- [ ] Receipts with the on-chain quote hash
- [ ] Send from any token (Jupiter)
- [ ] Live claim page (WebSocket)

## Attribution

Market data by [CoinGecko API](https://www.coingecko.com/en/api).

## License

MIT
