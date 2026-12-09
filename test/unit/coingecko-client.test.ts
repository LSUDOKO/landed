import { beforeEach, describe, expect, it, vi } from "vitest";
import { cgGet, getPlan, _clearCache, CoinGeckoError } from "@/lib/coingecko/client";

const KEY = "CG-secret-test-key";
const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

beforeEach(() => _clearCache());

describe("CoinGecko client", () => {
  it("detects the plan from the environment", () => {
    expect(getPlan({} as NodeJS.ProcessEnv)).toBe("public");
    expect(getPlan({ COINGECKO_API_KEY: KEY, COINGECKO_API_PLAN: "demo" } as NodeJS.ProcessEnv)).toBe("demo");
    expect(getPlan({ COINGECKO_API_KEY: KEY, COINGECKO_API_PLAN: "analyst" } as NodeJS.ProcessEnv)).toBe("pro");
    expect(getPlan({ COINGECKO_API_KEY: KEY } as NodeJS.ProcessEnv)).toBe("pro");
  });

  it("sends the pro key to the pro host and keeps it out of the source record", async () => {
    const f = vi.fn(async () => ok({ a: 1 }));
    const env = { COINGECKO_API_KEY: KEY, COINGECKO_API_PLAN: "pro" } as NodeJS.ProcessEnv;
    const r = await cgGet("/simple/price", { ids: "usd-coin" }, { ttlSeconds: 30, env, fetchImpl: f as typeof fetch });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://pro-api.coingecko.com/api/v3/simple/price?ids=usd-coin");
    expect((init.headers as Record<string, string>)["x-cg-pro-api-key"]).toBe(KEY);
    expect(JSON.stringify(r)).not.toContain(KEY);
    expect(r.source).toMatchObject({ endpoint: "/simple/price", plan: "pro", cacheAgeSeconds: 0 });
  });

  it("uses the demo header on the public host", async () => {
    const f = vi.fn(async () => ok({}));
    await cgGet("/ping", {}, { ttlSeconds: 1, env: { COINGECKO_API_KEY: KEY, COINGECKO_API_PLAN: "demo" } as NodeJS.ProcessEnv, fetchImpl: f as typeof fetch });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url.startsWith("https://api.coingecko.com/api/v3/ping")).toBe(true);
    expect((init.headers as Record<string, string>)["x-cg-demo-api-key"]).toBe(KEY);
  });

  it("caches within the TTL and reports cache age", async () => {
    let t = 1_000_000;
    const f = vi.fn(async () => ok({ v: 1 }));
    const opts = { ttlSeconds: 60, env: {} as NodeJS.ProcessEnv, fetchImpl: f as typeof fetch, now: () => t };
    await cgGet("/x", {}, opts);
    t += 20_000;
    const r = await cgGet("/x", {}, opts);
    expect(f).toHaveBeenCalledTimes(1);
    expect(r.source.cacheAgeSeconds).toBe(20);
    t += 50_000;
    await cgGet("/x", {}, opts);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("retries on 429 then succeeds", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 429, headers: { "retry-after": "0" } }))
      .mockResolvedValueOnce(ok({ fine: true }));
    const r = await cgGet<{ fine: boolean }>("/y", {}, { ttlSeconds: 1, env: {} as NodeJS.ProcessEnv, fetchImpl: f as typeof fetch });
    expect(r.data.fine).toBe(true);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("throws a typed error on 4xx", async () => {
    const f = vi.fn(async () => new Response("", { status: 401 }));
    await expect(cgGet("/z", {}, { ttlSeconds: 1, env: {} as NodeJS.ProcessEnv, fetchImpl: f as typeof fetch })).rejects.toBeInstanceOf(CoinGeckoError);
  });
});
