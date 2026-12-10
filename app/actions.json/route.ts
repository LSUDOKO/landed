import { actionJson } from "@/lib/actions";

/** Tells Blink clients which pages on this site are Solana Actions. */
export function GET() {
  return actionJson({
    rules: [
      { pathPattern: "/pay", apiPath: "/api/actions/pay" },
      { pathPattern: "/api/actions/**", apiPath: "/api/actions/**" },
    ],
  });
}
export const OPTIONS = GET;
