import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { HistoryClient } from "@/components/ClientOnly";

export const metadata: Metadata = { title: "My links · Landed" };

export default function HistoryPage() {
  return (
    <PageShell>
      <HistoryClient />
    </PageShell>
  );
}
