"use client";
import dynamic from "next/dynamic";

const loading = () => <p className="muted">Loading…</p>;
export const SendFlowClient = dynamic(() => import("./SendFlow"), { ssr: false, loading });
export const ClaimFlowClient = dynamic(() => import("./ClaimFlow"), { ssr: false, loading });
export const HistoryClient = dynamic(() => import("./History"), { ssr: false, loading });
export const ReceiptClient = dynamic(() => import("./Receipt"), { ssr: false, loading });
export const AlertWatcherClient = dynamic(() => import("./AlertWatcher"), { ssr: false });
export const RequestFlowClient = dynamic(() => import("./RequestFlow"), { ssr: false, loading });
export const PayFlowClient = dynamic(() => import("./PayFlow"), { ssr: false, loading });
