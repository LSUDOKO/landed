import { describe, expect, it } from "vitest";
import { alertHit, daysAtOrAbove, type RateAlert } from "@/lib/domain/alerts";

const a: RateAlert = { id: "1", fiat: "IDR", target: 18_500, createdAt: 0 };

describe("rate alerts", () => {
  it("fires at or above the target, never below", () => {
    expect(alertHit(a, 18_499.9)).toBe(false);
    expect(alertHit(a, 18_500)).toBe(true);
    expect(alertHit(a, 18_600)).toBe(true);
  });
  it("does not fire without a reachable rate, or twice", () => {
    expect(alertHit(a, null)).toBe(false);
    expect(alertHit(a, NaN)).toBe(false);
    expect(alertHit({ ...a, hit: { rate: 18_600, venue: "Indodax", at: 1 } }, 18_700)).toBe(false);
  });
  it("counts the days a target was reached", () => {
    const prices: [number, number][] = [[1, 18_400], [2, 18_500], [3, 18_550], [4, 18_300]];
    expect(daysAtOrAbove(prices, 18_500)).toEqual({ days: 2, total: 4 });
  });
});
