/** Fine interlaced line pattern, the security printing on a banknote. Pure SVG, decorative. */
export function Guilloche() {
  const paths: string[] = [];
  for (let k = 0; k < 14; k++) {
    let d = "";
    for (let x = 0; x <= 600; x += 6) {
      const y = 110 + Math.sin(x / 38 + k * 0.45) * (40 + k * 4) + Math.cos(x / 17 + k) * 8;
      d += `${x === 0 ? "M" : "L"}${x},${y.toFixed(1)} `;
    }
    paths.push(d);
  }
  return (
    <svg className="guilloche" viewBox="0 0 600 220" preserveAspectRatio="none" aria-hidden="true">
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#fff" strokeWidth="0.8" />
      ))}
    </svg>
  );
}
