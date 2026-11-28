import type { Address } from "./campaign";

/**
 * UploraEscrow deployment on QIE mainnet (deployed 2026-11-28, source verified on the explorer).
 * Deploy tx 0xdbc4ef4823cc0c2c6e48cbdfbd373eb30e1298c76a1ce493dae9efa82be472cc.
 */
export const DEPLOYMENT: { escrow: Address | null; deployBlock: bigint } = {
  escrow: "0x0d8C307303C17cfe4c1Bbe1A023C45B230F6D278",
  deployBlock: 12234723n,
};

/** The configured escrow address: env override first, then DEPLOYMENT. Null until deployed. */
export function escrowAddressConfig(): Address | null {
  const env = process.env.NEXT_PUBLIC_ESCROW_ADDRESS;
  return env && /^0x[0-9a-fA-F]{40}$/.test(env) ? (env as Address) : DEPLOYMENT.escrow;
}

/** Public links used across the site. Only real destinations go here. */
export const LINKS = {
  github: "https://github.com/Megacollins/uplora",
  uploraX: "https://x.com/UploraApp",
  uploraXHandle: "UploraApp",
  site: "https://uplora.vercel.app",
  qieWallet: "https://www.qiewallet.me/",
  qieId: "https://id.qie.digital/",
  qieDex: "https://www.dex.qie.digital/",
  qieX: "https://x.com/qieblockchain",
  qieTelegram: "https://t.me/HovRonQiblockchain",
} as const;
