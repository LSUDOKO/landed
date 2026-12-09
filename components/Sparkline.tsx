export function Sparkline({ prices, label }: { prices: [number, number][]; label: string }) {
  if (prices.length < 2) return null;
  const vals = prices.map((p) => p[1]);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 300},${58 - ((v - min) / (max - min || 1)) * 52}`).join(" ");
  const last = pts.split(" ").pop()!.split(",");
  return (
    <svg className="spark" viewBox="0 0 300 64" preserveAspectRatio="none" role="img" aria-label={label}>
      <polyline points={pts} fill="none" stroke="var(--guilloche)" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="3.5" fill="var(--ink)" />
    </svg>
  );
}
