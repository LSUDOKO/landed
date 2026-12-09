import "server-only";

/**
 * Server-only CoinGecko client. The API key never leaves this module: responses carry a `source` record (endpoint,
 * params, time, cache age, plan) for the provenance panel, never the key or the full URL with the key.
 */
export type Env = Record<string, string | undefined>;
export type Plan = "pro" | "demo" | "public";

export type Source = {
  endpoint: string;
  params: Record<string, string>;
  fetchedAt: string;
  cacheAgeSeconds: number;
  plan: Plan;
};

export type Sourced<T> = { data: T; source: Source };

export class CoinGeckoError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly endpoint: string,
  ) {
    super(message);
  }
}

export function getPlan(env: Env = process.env): Plan {
  const p = env.COINGECKO_API_PLAN?.toLowerCase();
  if (!env.COINGECKO_API_KEY) return "public";
  if (p === "pro" || p === "analyst" || p === "lite" || p === "enterprise") return "pro";
  return p === "demo" ? "demo" : "pro";
}

function baseFor(plan: Plan) {
  return plan === "pro" ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
}

function headersFor(plan: Plan, key: string | undefined): HeadersInit {
  const h: Record<string, string> = { accept: "application/json" };
  if (key && plan === "pro") h["x-cg-pro-api-key"] = key;
  if (key && plan === "demo") h["x-cg-demo-api-key"] = key;
  return h;
}

type Entry = { at: number; ttl: number; value: unknown };
const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type GetOptions = {
  ttlSeconds: number;
  env?: Env;
  fetchImpl?: typeof fetch;
  now?: () => number;
};

export async function cgGet<T>(endpoint: string, params: Record<string, string | number | boolean | undefined>, opts: GetOptions): Promise<Sourced<T>> {
  const env = opts.env ?? process.env;
  const now = opts.now ?? Date.now;
  const plan = getPlan(env);
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) if (v !== undefined) clean[k] = String(v);
  const qs = new URLSearchParams(clean).toString();
  const cacheKey = `${plan}:${endpoint}?${qs}`;

  const hit = cache.get(cacheKey);
  if (hit && now() - hit.at < hit.ttl * 1000) {
    return { data: hit.value as T, source: src(endpoint, clean, hit.at, now(), plan) };
  }

  let p = inflight.get(cacheKey) as Promise<T> | undefined;
  if (!p) {
    p = fetchWithRetry<T>(`${baseFor(plan)}${endpoint}${qs ? `?${qs}` : ""}`, headersFor(plan, env.COINGECKO_API_KEY), endpoint, opts.fetchImpl ?? fetch);
    inflight.set(cacheKey, p);
  }
  try {
    const value = await p;
    const at = now();
    cache.set(cacheKey, { at, ttl: opts.ttlSeconds, value });
    return { data: value, source: src(endpoint, clean, at, at, plan) };
  } catch (e) {
    // Serve stale data rather than nothing, but say how old it is.
    if (hit) return { data: hit.value as T, source: src(endpoint, clean, hit.at, now(), plan) };
    throw e;
  } finally {
    inflight.delete(cacheKey);
  }
}

async function fetchWithRetry<T>(url: string, headers: HeadersInit, endpoint: string, f: typeof fetch): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await f(url, { headers, cache: "no-store" });
    if (res.ok) return (await res.json()) as T;
    if ((res.status === 429 || res.status >= 500) && attempt < 2) {
      const retryAfter = Number(res.headers.get("retry-after"));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter, 10) * 1000 : 800 * (attempt + 1));
      continue;
    }
    throw new CoinGeckoError(`CoinGecko ${endpoint} returned ${res.status}`, res.status, endpoint);
  }
}

function src(endpoint: string, params: Record<string, string>, at: number, now: number, plan: Plan): Source {
  return { endpoint, params, fetchedAt: new Date(at).toISOString(), cacheAgeSeconds: Math.round((now - at) / 1000), plan };
}

/** Test hook. */
export function _clearCache() {
  cache.clear();
  inflight.clear();
}
