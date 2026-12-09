"use client";
import { HOME_CURRENCIES, saveHome } from "@/lib/home";

export function HomeCurrencySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor="home">You earn in</label>
      <select
        id="home"
        value={value}
        onChange={(e) => {
          saveHome(e.target.value);
          onChange(e.target.value);
        }}
      >
        {HOME_CURRENCIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </div>
  );
}
