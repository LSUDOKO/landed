import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Bricolage_Grotesque, IBM_Plex_Sans } from "next/font/google";
import { getNetwork } from "@/lib/solana/config";
import { AlertWatcherClient } from "@/components/ClientOnly";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"], weight: ["500", "700", "800"] });
const body = IBM_Plex_Sans({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  // Link previews (WhatsApp, Telegram) need absolute image URLs.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://landed.adoranto737.workers.dev"),
  applicationName: "Landed",
  appleWebApp: { capable: true, title: "Landed", statusBarStyle: "default" },
  title: "Landed: send dollars home, see what arrives",
  description:
    "Send USDC on Solana as a link. Before you send, see how many rupiah your family will get at each exchange, from live CoinGecko market data.",
};

export const viewport: Viewport = { themeColor: "#eef1ea" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  const network = getNetwork();
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="site-header">
          <Link href="/" className="wordmark" aria-label="Landed home">
            Landed
          </Link>
          <nav aria-label="Main">
            <Link href="/send">Send</Link>
            <Link href="/history">My links</Link>
          </nav>
          {network === "devnet" ? (
            <span className="net-badge" title="Test network: no real money moves. Rates are live market data.">
              Test network
            </span>
          ) : null}
        </header>
        <AlertWatcherClient />
        <main id="main">{children}</main>
        <footer className="site-footer">
          <p>
            Rates and prices:{" "}
            <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
              Data by CoinGecko API
            </a>
            . Money moves on Solana. Landed never holds your funds.
          </p>
          <p>
            <a href="https://github.com/LSUDOKO/landed" target="_blank" rel="noreferrer">
              Source code
            </a>
          </p>
        </footer>
      </body>
    </html>
  );
}
