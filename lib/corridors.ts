/**
 * Payout corridors. A corridor is "sendable" only when at least one venue is verified to accept the stablecoin over
 * Solana. Every other venue is still ranked by rate, but shown as "rate only", so the app never tells someone to send
 * money to a place it cannot reach.
 */
export type Venue = {
  /** CoinGecko exchange id */
  id: string;
  /** Stablecoins this venue is verified to accept on Solana, with the source of that claim. */
  solanaDeposits: { token: "USDC" | "USDT"; source: string; checked: string }[];
  /** Cash-out fees we could verify. Anything not listed is shown as "not included". */
  fees?: { bankWithdrawal?: number; minWithdrawal?: number; minOrder?: number; source: string; checked: string };
};

export type Corridor = {
  fiat: string;
  country: string;
  flag: string;
  /** The currency as people say it: "rupiah". */
  currencyName: string;
  /** Currency symbol / locale for formatting */
  locale: string;
  venues: Venue[];
};

export const CORRIDORS: Corridor[] = [
  {
    fiat: "IDR",
    currencyName: "rupiah",
    country: "Indonesia",
    flag: "🇮🇩",
    locale: "id-ID",
    venues: [
      {
        id: "indodax",
        solanaDeposits: [
          { token: "USDC", source: "https://blog.indodax.com/id_ID/penambahan-jaringan-solana-untuk-koin-usdc/", checked: "2026-12-09" },
        ],
        fees: {
          bankWithdrawal: 10_000,
          minWithdrawal: 100_000,
          minOrder: 25_000,
          source: "https://help.indodax.com/hc/id/articles/4416646599705-Rincian-Biaya-Transaksi-di-INDODAX",
          checked: "2026-12-09",
        },
      },
      { id: "toko_crypto", solanaDeposits: [] },
      { id: "bittime", solanaDeposits: [] },
    ],
  },
  {
    fiat: "INR",
    currencyName: "rupees",
    country: "India",
    flag: "🇮🇳",
    locale: "en-IN",
    venues: [{ id: "wazirx", solanaDeposits: [] }, { id: "koinpark", solanaDeposits: [] }, { id: "mudrex", solanaDeposits: [] }, { id: "koinbazar", solanaDeposits: [] }],
  },
  {
    fiat: "TRY",
    currencyName: "lira",
    country: "Türkiye",
    flag: "🇹🇷",
    locale: "tr-TR",
    venues: [{ id: "paribu", solanaDeposits: [] }, { id: "btcturk", solanaDeposits: [] }, { id: "bitlo", solanaDeposits: [] }, { id: "cointr", solanaDeposits: [] }],
  },
  {
    fiat: "BRL",
    currencyName: "reais",
    country: "Brazil",
    flag: "🇧🇷",
    locale: "pt-BR",
    venues: [{ id: "foxbit", solanaDeposits: [] }, { id: "brasil-bitcoin", solanaDeposits: [] }],
  },
];

export function getCorridor(fiat: string): Corridor | null {
  return CORRIDORS.find((c) => c.fiat === fiat.toUpperCase()) ?? null;
}

export function isSendable(c: Corridor, token: "USDC" | "USDT" = "USDC"): boolean {
  return c.venues.some((v) => v.solanaDeposits.some((d) => d.token === token));
}
