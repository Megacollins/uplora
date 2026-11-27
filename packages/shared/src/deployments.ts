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
