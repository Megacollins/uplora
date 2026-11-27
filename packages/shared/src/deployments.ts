import type { Address } from "./campaign";

/**
 * UploraEscrow deployment on QIE mainnet.
 * Filled in after `forge script script/Deploy.s.sol`. Until then the app runs in "not deployed" mode
 * and shows no campaign data (it never shows sample data as if it were real).
 */
export const DEPLOYMENT: { escrow: Address | null; deployBlock: bigint } = {
  escrow: null,
  deployBlock: 0n,
};

/** The configured escrow address: env override first, then DEPLOYMENT. Null until deployed. */
export function escrowAddressConfig(): Address | null {
  const env = process.env.NEXT_PUBLIC_ESCROW_ADDRESS;
  return env && /^0x[0-9a-fA-F]{40}$/.test(env) ? (env as Address) : DEPLOYMENT.escrow;
}

/** Public links used across the site. Only real destinations go here. */
export const LINKS = {
  github: "https://github.com/Megacollins/uplora",
  qieWallet: "https://www.qiewallet.me/",
  qieId: "https://id.qie.digital/",
  qieDex: "https://www.dex.qie.digital/",
  qieX: "https://x.com/qieblockchain",
  qieTelegram: "https://t.me/HovRonQiblockchain",
} as const;
