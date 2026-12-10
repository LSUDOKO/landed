import type { ReactNode } from "react";

/** One numbered step of a flow that really is a sequence: a brush numeral, a title, and its controls on glass. */
export function Step({ n, title, hint, children, id }: { n: number; title: string; hint?: string; children: ReactNode; id: string }) {
  return (
    <section className="step panel" aria-labelledby={id}>
      <header className="step-head">
        <span className="step-n" aria-hidden="true">
          {n}
        </span>
        <div>
          <h2 id={id}>{title}</h2>
          {hint ? <p className="small muted">{hint}</p> : null}
        </div>
      </header>
      <div className="stack">{children}</div>
    </section>
  );
}

/** Two-way switch, e.g. "You send" / "They get". Real radio inputs, so it works from the keyboard. */
export function Segmented<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="radiogroup" aria-label={name}>
      {options.map((o) => (
        <label key={o.value} className={o.value === value ? "on" : undefined}>
          <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} />
          {o.label}
        </label>
      ))}
    </div>
  );
}

/** Label / value lines for a breakdown. */
export function Rows({ rows }: { rows: ([string, ReactNode] | [string, ReactNode, "total"] | null | false)[] }) {
  return (
    <dl className="rows">
      {rows.filter(Boolean).map((r) => {
        const [k, v, kind] = r as [string, ReactNode, "total"?];
        return (
          <div key={k} className={kind}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        );
      })}
    </dl>
  );
}
