"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";

const LINKS = [
  { href: "/#rates", label: "Live rates" },
  { href: "/#how", label: "How it works" },
  { href: "/send", label: "Send" },
  { href: "/request", label: "Request" },
  { href: "/history", label: "My links" },
];

export function Nav({ testnet }: { testnet: boolean }) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));
  // Off the landing page there is no hero behind the bar, so it is always glass.
  const solid = scrolled || path !== "/";
  return (
    <header className={`nav${solid ? " scrolled" : ""}${open ? " open" : ""}`}>
      <div className="nav-bar">
        <Link href="/" className="nav-logo" aria-label="Landed home" onClick={() => setOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static art */}
          <img src="/art/logo.webp" alt="Landed" width={1400} height={438} />
        </Link>
        <nav className="nav-links" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="nav-side">
          {testnet ? (
            <span className="net-badge" title="Test network: no real money moves. Rates are live market data.">
              Test network
            </span>
          ) : null}
          <Link href="/send" className="btn small">
            Send money
          </Link>
          <button className="nav-toggle" aria-expanded={open} aria-controls="nav-sheet" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
            <span />
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.nav id="nav-sheet" className="nav-sheet glass" aria-label="Menu" initial={{ opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} transition={{ duration: 0.22 }}>
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
            <Link href="/send" className="btn wide" onClick={() => setOpen(false)}>
              Send money
            </Link>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
