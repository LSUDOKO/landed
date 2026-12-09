"use client";
import { CORRIDORS, isSendable } from "@/lib/corridors";

export function CurrencySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor="fiat">They receive</label>
      <select id="fiat" value={value} onChange={(e) => onChange(e.target.value)}>
        {CORRIDORS.map((c) => (
          <option key={c.fiat} value={c.fiat}>
            {c.flag} {c.fiat} {isSendable(c) ? "" : "(rates only)"}
          </option>
        ))}
      </select>
    </div>
  );
}
