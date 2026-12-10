import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";

export default function NotFound() {
  return (
    <PageShell>
      <div className="stack" style={{ ["--gap" as string]: "1.25rem" }}>
        <h1>Nothing landed here.</h1>
        <p className="lede">This page doesn&apos;t exist. If someone sent you a link, ask them to share the whole thing again: a claim link is long and easy to cut short.</p>
        <div className="row">
          <Link className="btn" href="/">
            Go to the start
          </Link>
          <Link className="btn secondary" href="/send">
            Send money
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
