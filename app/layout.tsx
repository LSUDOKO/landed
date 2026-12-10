import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Bricolage_Grotesque, Covered_By_Your_Grace, IBM_Plex_Sans } from "next/font/google";
import { getNetwork } from "@/lib/solana/config";
import { AlertWatcherClient } from "@/components/ClientOnly";
import { Nav } from "@/components/site/Nav";
import { MotionRoot } from "@/components/site/Motion";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"], weight: ["500", "700", "800"] });
const brush = Covered_By_Your_Grace({ variable: "--font-brush", subsets: ["latin"], weight: "400" });
const body = IBM_Plex_Sans({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  // Link previews (WhatsApp, Telegram) need absolute image URLs.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://landed.adoranto737.workers.dev"),
  applicationName: "Landed",
  appleWebApp: { capable: true, title: "Landed", statusBarStyle: "black-translucent" },
  title: "Landed: send dollars home, see what arrives",
  description:
    "Send USDC on Solana as a link. Before you send, see how many rupiah your family will get at each exchange, from live CoinGecko market data.",
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  const network = getNetwork();
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${brush.variable}`}>
      <head>
        {/* Without JavaScript nothing can animate in, so show everything in its finished state. */}
        <noscript>
          <style>{`main [style*="opacity"]{opacity:1!important;transform:none!important}main img[style*="clip-path"]{clip-path:none!important}mask path{opacity:1!important;stroke-dasharray:none!important}`}</style>
        </noscript>
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <MotionRoot>
          <Nav testnet={network === "devnet"} />
          <AlertWatcherClient />
          <main id="main">{children}</main>
        </MotionRoot>
        <footer className="site-footer">
          <div className="wrap">
            <div className="footer-grid">
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static art */}
                <img className="footer-logo" src="/art/logo.webp" alt="Landed" width={1400} height={438} />
                <p>Send dollars home as a link, and see what arrives before you send. Landed never holds your funds.</p>
                <a className="cg-attrib" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
                  <span>Data by CoinGecko API</span>
                  {/* eslint-disable-next-line @next/next/no-img-element -- CoinGecko's own mark */}
                  <img src="/logos/coingecko.svg" alt="CoinGecko" width={2344} height={512} />
                </a>
              </div>
              <div>
                <h2>Use it</h2>
                <ul>
                  <li>
                    <Link href="/send">Send money</Link>
                  </li>
                  <li>
                    <Link href="/request">Ask for money</Link>
                  </li>
                  <li>
                    <Link href="/history">My links</Link>
                  </li>
                  <li>
                    <Link href="/#rates">Live rates</Link>
                  </li>
                  <li>
                    <Link href="/#how">How it works</Link>
                  </li>
                </ul>
              </div>
              <div>
                <h2>Check it</h2>
                <ul>
                  <li>
                    <a href="https://github.com/LSUDOKO/landed" target="_blank" rel="noreferrer">
                      Source code
                    </a>
                  </li>
                  <li>
                    <a href="https://docs.coingecko.com" target="_blank" rel="noreferrer">
                      CoinGecko API docs
                    </a>
                  </li>
                  <li>
                    <a href="https://solana.com" target="_blank" rel="noreferrer">
                      Solana
                    </a>
                  </li>
                </ul>
              </div>
            </div>
            <div className="footer-base">
              <span>Money moves on Solana{network === "devnet" ? " (test network: no real money moves)" : ""}.</span>
              <span>Built for the CoinGecko consumer apps track.</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
