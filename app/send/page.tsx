import type { Metadata } from "next";
import { SendFlowClient } from "@/components/ClientOnly";

export const metadata: Metadata = { title: "Send a link · Landed" };

export default function SendPage() {
  return <SendFlowClient />;
}
