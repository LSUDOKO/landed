"use client";
/** Currencies migrant senders commonly earn in. The sender's pick is remembered on this device only. */
export const HOME_CURRENCIES = ["USD", "HKD", "SGD", "MYR", "TWD", "KRW", "JPY", "SAR", "AED", "QAR", "KWD", "EUR", "GBP", "AUD", "CAD"];
const KEY = "landed:home";
export const loadHome = () => (typeof localStorage === "undefined" ? "USD" : localStorage.getItem(KEY) ?? "USD");
export const saveHome = (c: string) => localStorage.setItem(KEY, c);
