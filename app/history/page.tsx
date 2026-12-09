import type { Metadata } from "next";
import { HistoryClient } from "@/components/ClientOnly";

export const metadata: Metadata = { title: "My links · Landed" };

export default function HistoryPage() {
  return <HistoryClient />;
}
