export type RateVerdict = {
  percentile: number;
  min: number;
  max: number;
  mean: number;
  days: number;
  tone: "good" | "typical" | "poor";
  headline: string;
};

/**
 * Where today's rate sits in the recent series. Higher is better for the recipient (more local currency per dollar).
 * percentile = share of past points strictly below the current rate.
 */
export function rateVerdict(series: [number, number][], current: number, fiat: string): RateVerdict | null {
  const values = series.map(([, v]) => v).filter((v) => Number.isFinite(v) && v > 0);
  if (values.length < 7) return null;
  const below = values.filter((v) => v < current).length;
  const percentile = Math.round((below / values.length) * 100);
  const days = Math.round((series[series.length - 1][0] - series[0][0]) / 86_400_000);
  const tone = percentile >= 70 ? "good" : percentile <= 30 ? "poor" : "typical";
  const headline =
    tone === "good"
      ? `Good day to send: ${fiat} per dollar is higher than on ${percentile}% of the last ${days} days.`
      : tone === "poor"
        ? `Below usual: ${fiat} per dollar was higher on ${100 - percentile}% of the last ${days} days.`
        : `A typical day: today's rate is in the middle of the last ${days} days.`;
  return {
    percentile,
    min: Math.min(...values),
    max: Math.max(...values),
    mean: values.reduce((a, b) => a + b, 0) / values.length,
    days,
    tone,
    headline,
  };
}
