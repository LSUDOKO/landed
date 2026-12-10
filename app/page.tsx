import Link from "next/link";
import { HomeQuote } from "@/components/HomeQuote";
import { BrushDraw, Drift, Enter, HeroParallax, Reveal, ScrollLines, Wipe } from "@/components/site/Motion";
import { LOGO, RIBBON_A, RIBBON_B } from "@/components/site/brushPaths";
import { CORRIDORS, isSendable } from "@/lib/corridors";

const BUILT_ON = [
  { role: "Rates from", name: "CoinGecko", href: "https://www.coingecko.com/en/api", logo: "/logos/coingecko.svg", w: 2344, h: 512, full: true },
  { role: "Money moves on", name: "Solana", href: "https://solana.com", logo: "/logos/solana.svg", w: 24, h: 24 },
  { role: "Dollars are", name: "USDC", href: "https://www.circle.com/usdc", logo: "/logos/circle.svg", w: 24, h: 24 },
  { role: "Swaps by", name: "Jupiter", href: "https://jup.ag", logo: "/logos/jupiter.svg", w: 128, h: 128 },
  { role: "Runs on", name: "Cloudflare", href: "https://workers.cloudflare.com", logo: "/logos/cloudflare.svg", w: 24, h: 24 },
];

const STEPS = [
  ["Type an amount", "Landed asks every exchange in your family's country what it pays for a dollar right now, and shows the rupiah for each one, fees included where it can verify them."],
  ["Create the link", "Connect a Solana wallet and approve once. The dollars sit in the link itself. Landed never holds them."],
  ["Send it like a message", "Paste the link into WhatsApp. It arrives with a card that says money is waiting. No app to install, no wallet, no fees to prepay."],
  ["They claim it", "They open the link, see what it is worth today, and paste their exchange deposit address. Unclaimed links can be cancelled and the money comes back."],
];

const CARDS = [
  { art: "bars", big: true, title: "Every exchange, side by side", body: "The same 25 dollars lands as a different amount at each exchange. Landed ranks them by what actually arrives and says which ones a link can reach." },
  { art: "plane", big: true, title: "Money that travels as a link", body: "One link, sent the way you already talk. The person receiving needs nothing set up to open it." },
  { art: "pulse", title: "A value that stays live", body: "The claim page refreshes every 15 seconds and says how the rate has moved since the link was sent." },
  { art: "bell", title: "Rate alerts", body: "Set a target rate and see how often it was reached in the last 90 days. Landed tells you when it comes back." },
  { art: "glass", title: "Pay with any token, checked first", body: "Hold SOL, JUP or BONK instead of dollars? Jupiter swaps it on the way, and CoinGecko's safety checks run before you sign." },
  { art: "envelope", title: "Nothing to install to claim", body: "No wallet, no seed phrase, no SOL for fees. The link carries what it needs." },
];

export default function Home() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <div className="hero-shade" aria-hidden="true" />
        <BrushDraw art={RIBBON_A} className="ribbon a" delay={0.15} each={1.5} />
        <BrushDraw art={RIBBON_B} className="ribbon b" delay={0.45} each={1.8} />
        <HeroParallax plate={<div />}>
          <BrushDraw art={LOGO} className="hero-logo" label="Landed" delay={0.5} each={0.5} gap={0.2} />
          <Enter delay={1.7}>
            <h1 id="hero-h">See what lands before you send.</h1>
          </Enter>
          <Enter delay={1.9}>
            <p className="lede">
              Send dollars home as a link. Before you send, see how many rupiah your family will get at every exchange,
              from live CoinGecko market data.
            </p>
          </Enter>
          <Enter delay={2.1} className="row">
            <Link className="btn" href="/send">
              Send money
            </Link>
            <a className="btn secondary" href="#rates">
              See live rates
            </a>
          </Enter>
        </HeroParallax>
        <a className="scroll-cue" href="#rates" aria-label="Scroll to live rates" />
      </section>

      <section className="trust" aria-label="What Landed is built on">
        <div className="wrap">
          <ul>
            {BUILT_ON.map((b, i) => (
              <li key={b.name}>
                <Reveal delay={i * 0.07} y={14}>
                  <span>{b.role}</span>
                  <a href={b.href} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element -- partner marks, pre-sized SVG */}
                    <img src={b.logo} alt={b.full ? b.name : ""} width={b.w} height={b.h} />
                    {b.full ? null : b.name}
                  </a>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band" id="rates" aria-labelledby="rates-h">
        <div className="wrap quote-band">
          <Reveal className="band-head">
            <h2 id="rates-h">Type a number. Watch it land.</h2>
            <p>
              This is the real thing, not a demo: live order-book prices from CoinGecko, compared across the exchanges
              that trade dollars for the currency you pick. Change the amount and the country.
            </p>
          </Reveal>
          <Reveal delay={0.1} className="quote-card glass">
            <HomeQuote />
          </Reveal>
        </div>
      </section>

      <section className="band" id="how" aria-labelledby="how-h">
        <div className="wrap how-wrap">
          <Drift by={70} className="ribbon">
            <BrushDraw art={RIBBON_A} inView each={1.6} />
          </Drift>
          <Reveal className="band-head">
            <h2 id="how-h">Four steps, one link.</h2>
          </Reveal>
          <ScrollLines>
            <ol>
              {STEPS.map(([title, body], i) => (
                <li key={title}>
                  <Reveal y={20}>
                    <span className="n" aria-hidden="true">
                      {i + 1}
                    </span>
                  </Reveal>
                  <Reveal delay={0.08}>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </ScrollLines>
        </div>
      </section>

      <section className="band" aria-labelledby="ways-h">
        <div className="wrap">
          <Reveal className="band-head">
            <h2 id="ways-h">Two ways to move it.</h2>
            <p>Whoever starts, the other person sees the amount in their own money before anything is sent.</p>
          </Reveal>
          <div className="ways">
            <Reveal className="way glass">
              <h3>You send a link</h3>
              <ul>
                <li>Type dollars, or type the rupiah they should get and Landed works out the dollars.</li>
                <li>They claim it to their exchange with no wallet and no fees.</li>
                <li>Unclaimed? Cancel it and the money comes back.</li>
              </ul>
              <Link className="btn" href="/send">
                Send money
              </Link>
            </Reveal>
            <Reveal delay={0.1} className="way glass">
              <h3>They ask with a request</h3>
              <ul>
                <li>They say what they need in their own money and paste their deposit address once.</li>
                <li>You open the request and pay in one transaction, straight to that address.</li>
                <li>Every request is also a Solana Blink, so it can be paid from inside a wallet.</li>
              </ul>
              <Link className="btn secondary" href="/request">
                Ask for money
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="what-h">
        <div className="wrap">
          <Reveal className="band-head">
            <h2 id="what-h">What you get that a bank transfer hides.</h2>
          </Reveal>
          <div className="cards">
            {CARDS.map((c, i) => (
              <Reveal key={c.art} delay={(i < 2 ? i : i - 2) * 0.07} className={`card glass${c.big ? " big" : ""}`}>
                <div className="card-art">
                  <Wipe src={`/art/spot-${c.art}.webp`} w={960} h={720} delay={0.15 + (i < 2 ? i : i - 2) * 0.07} />
                </div>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="lands-h">
        <div className="wrap">
          <Reveal className="band-head">
            <h2 id="lands-h">Where it lands.</h2>
            <p>
              A country is marked ready only when an exchange there is verified to accept dollar deposits over Solana.
              Everywhere else Landed still compares the rates, and says plainly that it cannot deliver yet.
            </p>
          </Reveal>
          <ul className="lands">
            {CORRIDORS.map((c, i) => (
              <li key={c.fiat}>
                <Reveal delay={i * 0.05} y={16}>
                  <span className="cur">{c.currencyName}</span>
                </Reveal>
                <span className="where">
                  {c.country} · {c.venues.length} exchanges compared
                </span>
                <span className="state">{isSendable(c) ? <b>Links claim here today</b> : <i>Rates only for now</i>}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band" aria-labelledby="plain-h">
        <div className="wrap">
          <Reveal className="band-head">
            <h2 id="plain-h">Said plainly.</h2>
          </Reveal>
          <div className="plain">
            <Reveal className="glass">
              <h3>Landed never holds your money</h3>
              <p>The dollars sit in the link on Solana until they are claimed or you cancel. There is no Landed account to freeze.</p>
            </Reveal>
            <Reveal delay={0.08} className="glass">
              <h3>The numbers are not made up</h3>
              <p>Every rate comes from CoinGecko with its source and time shown. When a fee cannot be verified, it is listed as not included.</p>
            </Reveal>
            <Reveal delay={0.16} className="glass">
              <h3>The code is open</h3>
              <p>
                Read it, run it, check it:{" "}
                <a href="https://github.com/LSUDOKO/landed" target="_blank" rel="noreferrer">
                  github.com/LSUDOKO/landed
                </a>
                .
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="closer" aria-labelledby="closer-h">
        <Drift by={40} className="ribbon b">
          <BrushDraw art={RIBBON_B} inView each={1.6} />
        </Drift>
        <div className="wrap">
          <Reveal>
            <h2 id="closer-h">Send it home.</h2>
            <p>See the amount first. Then send the link.</p>
            <Link className="btn" href="/send">
              Send money
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
