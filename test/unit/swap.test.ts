import { describe, expect, it } from "vitest";
import { classifySafety, solNeededForSwap, swapPremiumPct } from "@/lib/domain/swap";

const clean = { gt_score: 90, mint_authority: "no", freeze_authority: "no", is_honeypot: "no", holders: { count: 1000, distribution_percentage: { top_10: "30" } } };

describe("swap premium vs CoinGecko price", () => {
  it("is the extra cost over market price, in percent", () => {
    expect(swapPremiumPct(101, 0.25, 25)).toBeCloseTo(1, 6);
    expect(swapPremiumPct(100, 0.25, 25)).toBeCloseTo(0, 6);
  });
  it("refuses to guess without a price", () => {
    expect(swapPremiumPct(100, 0, 25)).toBeNull();
    expect(swapPremiumPct(0, 0.25, 25)).toBeNull();
  });
});

describe("token safety", () => {
  it("passes a clean token", () => {
    expect(classifySafety(clean)).toEqual({ level: "ok", reasons: [], notes: [] });
  });
  it("never reads an unknown honeypot check as safe", () => {
    const s = classifySafety({ ...clean, is_honeypot: "unknown" });
    expect(s.level).toBe("ok");
    expect(s.notes).toHaveLength(1);
  });
  it("flags honeypots as danger and authorities or concentration as caution", () => {
    expect(classifySafety({ ...clean, is_honeypot: "yes" }).level).toBe("danger");
    expect(classifySafety({ ...clean, mint_authority: "yes" }).level).toBe("caution");
    expect(classifySafety({ ...clean, holders: { count: 5, distribution_percentage: { top_10: "95" } } }).level).toBe("caution");
    expect(classifySafety({ ...clean, gt_score: 12 }).level).toBe("caution");
    expect(classifySafety(null).level).toBe("caution");
  });
});

describe("SOL needed to pay with a swap", () => {
  const base = { maxIn: 1_000_000_000n, linkSol: 4_000_000n, tokenAccountRent: 2_000_000n, priorityFee: 50_000n };
  it("adds the swap input only when paying with SOL", () => {
    const fees = 10_000n + 50_000n;
    expect(solNeededForSwap({ ...base, inputIsSol: false })).toBe(4_000_000n + 2_000_000n + fees);
    expect(solNeededForSwap({ ...base, inputIsSol: true })).toBe(1_000_000_000n + 2_000_000n + 4_000_000n + 2_000_000n + fees);
  });
});
