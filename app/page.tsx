import { HomeQuote } from "@/components/HomeQuote";

export default function Home() {
  return (
    <div className="stack" style={{ ["--gap" as string]: "1.75rem" }}>
      <section>
        <h1>See what lands before you send.</h1>
        <p className="lede">
          Send dollars home as a link. Your family opens it, pastes their exchange deposit address, and cashes out in
          rupiah. You see the rupiah amount first, compared across every exchange, from live CoinGecko market data.
        </p>
      </section>
      <HomeQuote />
      <section className="panel stack" aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol className="steps">
          <li>Type an amount. Landed compares what each exchange in the recipient&apos;s country pays for it.</li>
          <li>Connect your Solana wallet and create a link. The USDC sits in the link, not with us.</li>
          <li>Send the link on WhatsApp. The recipient needs no wallet and no SOL for fees.</li>
          <li>They paste their Indodax USDC deposit address and claim. You can cancel any unclaimed link.</li>
        </ol>
      </section>
    </div>
  );
}
