"use client";
import { useSyncExternalStore } from "react";
import type { RateAlert } from "@/lib/domain/alerts";

/** Rate alerts live in this browser only; Landed checks them while a Landed page is open. */
const KEY = "landed:alerts:v1";
const EVENT = "landed:alerts";
const EMPTY: RateAlert[] = [];
let cache: { raw: string | null; list: RateAlert[] } = { raw: null, list: EMPTY };

function read(): RateAlert[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let list = EMPTY;
    try {
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) list = parsed;
    } catch {}
    cache = { raw, list };
  }
  return cache.list;
}

export function saveAlerts(list: RateAlert[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useAlerts(): RateAlert[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
