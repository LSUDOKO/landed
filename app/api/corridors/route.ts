import { CORRIDORS, isSendable } from "@/lib/corridors";
import { json } from "@/lib/http";

export function GET() {
  return json(
    CORRIDORS.map((c) => ({
      fiat: c.fiat,
      country: c.country,
      flag: c.flag,
      locale: c.locale,
      sendable: isSendable(c),
      venues: c.venues.map((v) => ({ id: v.id, solanaDeposits: v.solanaDeposits, fees: v.fees ?? null })),
    })),
  );
}
