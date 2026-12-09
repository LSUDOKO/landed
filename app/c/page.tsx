import type { Metadata } from "next";
import { ClaimFlowClient } from "@/components/ClientOnly";

export const metadata: Metadata = {
  title: "You've been sent money · Landed",
  description: "Open this link to claim money sent to you with Landed.",
  referrer: "no-referrer",
};

export default function ClaimPage() {
  return <ClaimFlowClient />;
}
