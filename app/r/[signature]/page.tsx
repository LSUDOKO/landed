import type { Metadata } from "next";
import { ReceiptClient } from "@/components/ClientOnly";

export const metadata: Metadata = { title: "Receipt · Landed" };

export default async function ReceiptPage({ params }: PageProps<"/r/[signature]">) {
  const { signature } = await params;
  return <ReceiptClient sig={signature} />;
}
