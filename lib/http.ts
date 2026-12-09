export function json(data: unknown, init?: ResponseInit) {
  return Response.json(data, { ...init, headers: { "cache-control": "no-store", ...(init?.headers ?? {}) } });
}

export function bad(message: string, status = 400) {
  return json({ error: message }, { status });
}
