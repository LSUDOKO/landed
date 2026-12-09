import { createKeyPairSignerFromPrivateKeyBytes, getBase58Decoder, getBase58Encoder, type KeyPairSigner } from "@solana/kit";

/** A claim link's secret: a 32-byte Ed25519 private key, carried base58-encoded in the URL #fragment. */
export function newLinkSeed(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32));
}

export function seedToFragment(seed: Uint8Array): string {
  return getBase58Decoder().decode(seed);
}

export function fragmentToSeed(fragment: string): Uint8Array {
  const bytes = getBase58Encoder().encode(fragment.trim());
  if (bytes.length !== 32) throw new Error("This claim link is incomplete or damaged.");
  return new Uint8Array(bytes);
}

export function signerFromSeed(seed: Uint8Array): Promise<KeyPairSigner> {
  return createKeyPairSignerFromPrivateKeyBytes(seed);
}

/** Reads `#k=<secret>` (or a bare `#<secret>`) from a URL hash. */
export function parseClaimHash(hash: string): string | null {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  return params.get("k") ?? (raw.includes("=") ? null : raw);
}
