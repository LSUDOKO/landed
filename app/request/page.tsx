import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { RequestFlowClient } from "@/components/ClientOnly";

export const metadata: Metadata = { title: "Ask for money · Landed", description: "Say what you need in your own money and get a link anyone can pay in one step." };

export default function RequestPage() {
  return (
    <PageShell wide>
      <RequestFlowClient />
    </PageShell>
  );
}
