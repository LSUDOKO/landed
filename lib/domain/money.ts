/** Parse a user-typed decimal ("25", "25.5", "25,50") into token base units. Returns null when it is not a valid amount. */
export function toBaseUnits(input: string, decimals: number): bigint | null {
  const s = input.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  if (frac.length > decimals) return null;
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(frac.padEnd(decimals, "0") || "0");
}

export function fromBaseUnits(units: bigint, decimals: number): number {
  return Number(units) / 10 ** decimals;
}

export function formatFiat(value: number, fiat: string, locale = "en-US"): string {
  const zeroDecimals = ["IDR", "VND", "KRW", "JPY", "NGN"].includes(fiat);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: fiat,
    maximumFractionDigits: zeroDecimals ? 0 : 2,
    minimumFractionDigits: zeroDecimals ? 0 : 2,
  }).format(value);
}

export function formatToken(value: number, symbol: string): string {
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(value)} ${symbol}`;
}

export function formatPct(value: number, digits = 2): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(digits)}%`;
}
