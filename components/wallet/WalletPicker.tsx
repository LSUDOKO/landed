"use client";
import { useConnect, useConnectedWallet, useDisconnect, useWallets, WalletReadyGate } from "@solana/kit-plugin-wallet/react";
import type { AppClient } from "./client";

function Picker({ client }: { client: AppClient }) {
  const wallets = useWallets(client);
  const connected = useConnectedWallet(client);
  const { dispatch: connect, isRunning, error } = useConnect(client);
  const { dispatch: disconnect } = useDisconnect(client);

  if (connected) {
    return (
      <p className="small">
        Paying from <span className="addr">{connected.account.address.slice(0, 4)}…{connected.account.address.slice(-4)}</span>{" "}
        <button className="linkish" onClick={() => disconnect()}>
          Use another wallet
        </button>
      </p>
    );
  }
  if (!wallets.length) {
    return (
      <p className="notice">
        No Solana wallet found in this browser. Install{" "}
        <a href="https://phantom.com/download" target="_blank" rel="noreferrer">
          Phantom
        </a>{" "}
        or{" "}
        <a href="https://solflare.com/download" target="_blank" rel="noreferrer">
          Solflare
        </a>
        , then reload this page.
      </p>
    );
  }
  return (
    <div className="stack" style={{ ["--gap" as string]: ".5rem" }}>
      {wallets.map((w) => (
        <button key={w.name} className="btn secondary wide" disabled={isRunning} onClick={() => connect(w)}>
          {w.icon ? (
            // eslint-disable-next-line @next/next/no-img-element -- wallet icons are data: URIs from the wallet itself
            <img src={w.icon} alt="" width={22} height={22} />
          ) : null}
          Connect {w.name}
        </button>
      ))}
      {error ? <p className="notice danger small">{error instanceof Error ? error.message : "The wallet did not connect."}</p> : null}
    </div>
  );
}

export function WalletPicker({ client }: { client: AppClient }) {
  return (
    <WalletReadyGate client={client} fallback={<p className="muted">Looking for wallets…</p>}>
      <Picker client={client} />
    </WalletReadyGate>
  );
}
