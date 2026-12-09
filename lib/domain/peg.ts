export type PegCheck = { onchainUsd: number; aggregateUsd: number; deviationPct: number; ok: boolean };

/** Compares the stablecoin's Solana DEX price with CoinGecko's aggregate price. Warn above 0.5%. */
export function pegCheck(onchainUsd: number | null, aggregateUsd: number | null, limitPct = 0.5): PegCheck | null {
  if (!onchainUsd || !aggregateUsd) return null;
  const deviationPct = (onchainUsd / aggregateUsd - 1) * 100;
  return { onchainUsd, aggregateUsd, deviationPct, ok: Math.abs(deviationPct) <= limitPct && Math.abs(onchainUsd - 1) * 100 <= 2 };
}
