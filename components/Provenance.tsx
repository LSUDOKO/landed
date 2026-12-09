import type { Source } from "@/lib/coingecko/client";

/** "Where these numbers come from": every CoinGecko call behind the screen, with time and cache age. */
export function Provenance({ sources }: { sources: (Source | null | undefined)[] }) {
  const list = sources.filter(Boolean) as Source[];
  if (!list.length) return null;
  return (
    <details className="provenance">
      <summary>Where these numbers come from</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">CoinGecko endpoint</th>
            <th scope="col">Fetched</th>
          </tr>
        </thead>
        <tbody>
          {list.map((s, i) => (
            <tr key={i}>
              <td>
                <code>
                  {s.endpoint}
                  {Object.keys(s.params).length ? `?${new URLSearchParams(s.params).toString()}` : ""}
                </code>
              </td>
              <td>
                {new Date(s.fetchedAt).toLocaleTimeString()}
                {s.cacheAgeSeconds > 0 ? ` (cached ${s.cacheAgeSeconds}s)` : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted" style={{ marginTop: ".5rem" }}>
        Data by CoinGecko API. Exchange rates are live mainnet market data on every network.
      </p>
    </details>
  );
}
