/** A "tell me when" rate alert: fires when a reachable exchange pays at least `target` per dollar. */
export type RateAlert = {
  id: string;
  fiat: string;
  /** Local currency per 1 USDC. */
  target: number;
  createdAt: number;
  hit?: { rate: number; venue: string; at: number };
};

export function alertHit(alert: RateAlert, bestRate: number | null): boolean {
  return !alert.hit && bestRate !== null && Number.isFinite(bestRate) && bestRate >= alert.target;
}

/** On how many of the given daily prices the rate was at or above `target`: helps pick a target that can happen. */
export function daysAtOrAbove(prices: [number, number][], target: number): { days: number; total: number } {
  return { days: prices.filter(([, p]) => p >= target).length, total: prices.length };
}
