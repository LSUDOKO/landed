/**
 * The claim page in the two languages its readers use. It is the one page a person with no crypto background lands
 * on from a chat message, so it speaks Indonesian when their phone does. Everything else on the site is English.
 */
export type Lang = "en" | "id";
const KEY = "landed:lang";

export function loadLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "en" || saved === "id") return saved;
  } catch {}
  return typeof navigator !== "undefined" && /^id\b/i.test(navigator.language) ? "id" : "en";
}
export function saveLang(l: Lang) {
  try {
    localStorage.setItem(KEY, l);
  } catch {}
}

const en = {
  needsLink: "This page needs the full claim link. Ask the sender to share it again.",
  damaged: "This claim link is damaged.",
  opening: "Opening your link…",
  noNetwork: "Couldn't reach the Solana network. Check your connection and reload.",
  claimedCaption: "This link has been claimed",
  landed: "Landed.",
  alreadyClaimed: "Already claimed",
  onItsWay: (venue: string) => `The USDC is on its way to your exchange account. ${venue} usually shows Solana deposits within a few minutes.`,
  alreadyOut: "The money in this link was already sent out, either to the recipient or back to the sender.",
  seeTx: "See the transaction",
  receipt: "Receipt",
  toLocal: (cur: string) => `Turn it into ${cur}`,
  sell: (venue: string, fiat: string) => `In ${venue}, open the USDC/${fiat} market and sell your USDC.`,
  withdraw: "Withdraw the rupiah to your bank account. Indodax charges Rp10.000 per bank withdrawal; the minimum is Rp100.000.",
  notOurs: "This link holds money but wasn't created by Landed, so it can't be claimed here. Ask the sender how they made it.",
  empty: (net: string) => `This link is empty. It may not be funded yet, or it was made on a different network than this site (${net}). Ask the sender to check.`,
  badAddress: "That doesn't look like a Solana address. Copy it again from Indodax.",
  ownAddress: "That's the link's own address. Paste your deposit address.",
  cantCheck: "Couldn't check that address.",
  claimFailed: "The claim didn't go through. Nothing was sent; try again.",
  sentYou: (a: string) => `Someone sent you ${a} USDC. Today that's about`,
  inAt: (cur: string, venue: string, fee: boolean) => `in ${cur} at ${venue}${fee ? ", after the bank withdrawal fee" : ""}. The rate moves until you sell.`,
  loadingRate: "Loading today's rate…",
  live: "Live:",
  lastTraded: "last traded",
  at: "at",
  perDollar: "per dollar",
  same: ", about the same as when it was sent.",
  moved: (up: boolean, pct: string) => `, ${up ? "up" : "down"} ${pct}% since it was sent.`,
  whenSent: (rate: string, venue: string) => `When it was sent: ${rate} per dollar at ${venue}. Data by CoinGecko API.`,
  stillClaim: " You can still claim it and add to it later.",
  claimTitle: "Claim it to your exchange account",
  testnet: "This is the test network. Paste any Solana devnet wallet address; no real money moves.",
  step1: "Open Indodax, go to Wallet, pick USDC and tap Deposit.",
  step2a: "Choose the ",
  step2b: " network. Other networks will lose the money.",
  step3: "Copy the deposit address and paste it below.",
  destLabel: "Your USDC deposit address (Solana)",
  paste: "Paste address",
  isTokenAccount: "This is a USDC deposit account. The USDC will go straight into it.",
  hasAccount: "This wallet already has a USDC account. The USDC will go into it.",
  noAccount: "This wallet has no USDC account yet. The link pays to create one, so it still costs you nothing.",
  copied: "I copied the address from the Solana network option.",
  claiming: "Claiming…",
  claim: (a: string) => `Claim ${a} USDC`,
  check: "Check address",
  noWallet: "You don't need a crypto wallet or SOL. The link pays its own network fee.",
  ago: (s: number) => (s < 90 ? `${s}s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`),
};

const id: typeof en = {
  needsLink: "Halaman ini memerlukan link klaim yang lengkap. Minta pengirim membagikannya lagi.",
  damaged: "Link klaim ini rusak.",
  opening: "Membuka link Anda…",
  noNetwork: "Tidak bisa terhubung ke jaringan Solana. Periksa koneksi Anda lalu muat ulang.",
  claimedCaption: "Link ini sudah diklaim",
  landed: "Sampai.",
  alreadyClaimed: "Sudah diklaim",
  onItsWay: (venue) => `USDC sedang menuju akun exchange Anda. ${venue} biasanya menampilkan deposit Solana dalam beberapa menit.`,
  alreadyOut: "Uang di link ini sudah dikirim, ke penerima atau kembali ke pengirim.",
  seeTx: "Lihat transaksi",
  receipt: "Bukti",
  toLocal: (cur) => `Tukarkan ke ${cur}`,
  sell: (venue, fiat) => `Di ${venue}, buka pasar USDC/${fiat} lalu jual USDC Anda.`,
  withdraw: "Tarik rupiah ke rekening bank Anda. Indodax mengenakan Rp10.000 per penarikan bank; minimal penarikan Rp100.000.",
  notOurs: "Link ini berisi uang tetapi tidak dibuat oleh Landed, jadi tidak bisa diklaim di sini. Tanyakan kepada pengirim cara membuatnya.",
  empty: (net) => `Link ini kosong. Mungkin belum diisi, atau dibuat di jaringan yang berbeda dengan situs ini (${net}). Minta pengirim memeriksanya.`,
  badAddress: "Itu sepertinya bukan alamat Solana. Salin lagi dari Indodax.",
  ownAddress: "Itu alamat link ini sendiri. Tempel alamat deposit Anda.",
  cantCheck: "Alamat itu tidak bisa diperiksa.",
  claimFailed: "Klaim tidak berhasil. Tidak ada yang terkirim; coba lagi.",
  sentYou: (a) => `Seseorang mengirimi Anda ${a} USDC. Hari ini nilainya sekitar`,
  inAt: (cur, venue, fee) => `dalam ${cur} di ${venue}${fee ? ", setelah biaya penarikan bank" : ""}. Kurs terus berubah sampai Anda menjualnya.`,
  loadingRate: "Memuat kurs hari ini…",
  live: "Langsung:",
  lastTraded: "terakhir diperdagangkan",
  at: "pada",
  perDollar: "per dolar",
  same: ", hampir sama seperti saat dikirim.",
  moved: (up, pct) => `, ${up ? "naik" : "turun"} ${pct}% sejak dikirim.`,
  whenSent: (rate, venue) => `Saat dikirim: ${rate} per dolar di ${venue}. Data dari CoinGecko API.`,
  stillClaim: " Anda tetap bisa mengklaimnya dan menambahnya nanti.",
  claimTitle: "Klaim ke akun exchange Anda",
  testnet: "Ini jaringan uji coba. Tempel alamat dompet Solana devnet mana saja; tidak ada uang sungguhan yang berpindah.",
  step1: "Buka Indodax, masuk ke Wallet, pilih USDC lalu ketuk Deposit.",
  step2a: "Pilih jaringan ",
  step2b: ". Jaringan lain akan membuat uangnya hilang.",
  step3: "Salin alamat deposit lalu tempel di bawah.",
  destLabel: "Alamat deposit USDC Anda (Solana)",
  paste: "Tempel alamat",
  isTokenAccount: "Ini akun deposit USDC. USDC akan langsung masuk ke sana.",
  hasAccount: "Dompet ini sudah punya akun USDC. USDC akan masuk ke sana.",
  noAccount: "Dompet ini belum punya akun USDC. Link ini yang membayar pembuatannya, jadi Anda tetap tidak dikenai biaya.",
  copied: "Saya menyalin alamat dari pilihan jaringan Solana.",
  claiming: "Mengklaim…",
  claim: (a) => `Klaim ${a} USDC`,
  check: "Periksa alamat",
  noWallet: "Anda tidak perlu dompet kripto atau SOL. Link ini membayar sendiri biaya jaringannya.",
  ago: (s) => (s < 90 ? `${s} detik lalu` : s < 5400 ? `${Math.round(s / 60)} menit lalu` : `${Math.round(s / 3600)} jam lalu`),
};

export const CLAIM_TEXT: Record<Lang, typeof en> = { en, id };
export type ClaimText = typeof en;
