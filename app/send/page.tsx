import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { SendFlowClient } from "@/components/ClientOnly";

export const metadata: Metadata = { title: "Send a link · Landed" };

export default function SendPage() {
  return (
    <PageShell wide>
      <SendFlowClient />
    </PageShell>
  );
}
