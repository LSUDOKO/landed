export type Ticker = {
  base: string;
  target: string;
  market: { name: string; identifier: string };
  last: number;
  volume: number;
  cost_to_move_up_usd?: number | null;
  cost_to_move_down_usd?: number | null;
  converted_last: { usd: number };
  converted_volume: { usd: number };
  trust_score: string | null;
  bid_ask_spread_percentage: number | null;
  last_traded_at: string;
  is_anomaly: boolean;
  is_stale: boolean;
  trade_url: string | null;
  coin_id: string;
};

export type TickersResponse = { name: string; tickers: Ticker[] };

export type SimplePrice = Record<string, Record<string, number>>;

export type ExchangeRates = { rates: Record<string, { name: string; unit: string; value: number; type: string }> };

export type MarketChart = { prices: [number, number][] };

export type Exchange = { id: string; name: string; country: string | null; trust_score: number | null; image?: string; url?: string };

export type OnchainTokenPrice = { data: { attributes: { token_prices: Record<string, string | null> } } };


/** GeckoTerminal on-chain token (`/onchain/networks/{net}/tokens/{address}`). Numbers arrive as strings. */
export type OnchainToken = {
  data: { attributes: { address: string; name: string; symbol: string; decimals: number; image_url: string | null; price_usd: string | null; coingecko_coin_id: string | null } };
};

/** `/onchain/networks/{net}/tokens/{address}/info`: authorities, honeypot check, score and holder spread. */
export type OnchainTokenInfo = {
  data: {
    attributes: {
      gt_score: number | null;
      gt_verified?: boolean;
      mint_authority: string | null;
      freeze_authority: string | null;
      is_honeypot: string | null;
      holders?: { count: number | null; distribution_percentage?: { top_10?: string | number | null } } | null;
    };
  };
};
