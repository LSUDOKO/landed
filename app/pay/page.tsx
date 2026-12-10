import type { Metadata } from "next";
import { PageShell } from "@/components/site/PageShell";
import { PayFlowClient } from "@/components/ClientOnly";

export const metadata: Metadata = {
  title: "Pay a request · Landed",
  description: "Someone asked you for money with Landed. See what they will get, then pay in one step.",
  openGraph: { title: "Someone asked you for money", description: "Open the link to see what they will get today, and pay in one step." },
};

export default function PayPage() {
  return (
    <PageShell wide>
      <PayFlowClient />
    </PageShell>
  );
}
