import { ADDRESSES } from "./addresses";

export type Address = `0x${string}`;
export type Hex = `0x${string}`;

/** On-chain actions a campaign can require. */
export type ActionConfig =
  | {
      kind: "qiedex_swap";
      /** Minimum USD value of the swap (priced from QUSDC = $1, WQIE via QIE Oracle). */
      minUsd: number;
      /** Optional: only swaps through pairs that contain this token count. */
      token?: Address;
    }
  | {
      kind: "qielend_supply";
      market: keyof typeof ADDRESSES.QIELEND_MARKETS;
      minUsd: number;
    }
  | {
      kind: "generic_event";
      contract: Address;
      /** Human-readable event signature, e.g. "event Deposit(address indexed user, uint256 amount)" */
      event: string;
      /** Name of the event argument holding the user address. Use "tx.from" for the transaction sender. */
      userArg: string;
      /** Optional value argument and its minimum raw (integer) value. */
      valueArg?: string;
      minValue?: string;
    };

export type Eligibility = {
  /** Wallet must hold at least one .qie name (QIE ID registry balanceOf > 0). */
  requireQieId: boolean;
  /** Minimum number of transactions the wallet sent before (nonce). 0 = no check. */
  minTxCount: number;
};

export type Category = "defi" | "trading" | "lending" | "new" | "other";

/** JSON stored in the CampaignCreated / CampaignMetadataUpdated event. */
export type CampaignMetadata = {
  v: 1;
  title: string;
  description: string;
  category: Category;
  partner: { name: string; url: string };
  action: ActionConfig;
  eligibility: Eligibility;
};

/** Partner sites that Uplora has confirmed belong to the dApp. Links elsewhere show "unverified link". */
export const VERIFIED_PARTNERS: Record<string, string> = {
  "www.dex.qie.digital": "QIEDex",
  "dex.qie.digital": "QIEDex",
  "www.swap.dex.qie.digital": "QIEDex",
  "swap.dex.qie.digital": "QIEDex",
  "www.qielend.qie.digital": "QIELend",
  "qielend.qie.digital": "QIELend",
};

export function partnerVerification(url: string): { verified: boolean; host: string } {
  try {
    const u = new URL(url);
    return { verified: u.protocol === "https:" && u.hostname in VERIFIED_PARTNERS, host: u.hostname };
  } catch {
    return { verified: false, host: "" };
  }
}

export const ACTION_TEMPLATES = {
  qiedex_swap: {
    label: "QIEDex swap",
    partner: { name: "QIEDex", url: "https://www.swap.dex.qie.digital/swap" },
    describe: (a: Extract<ActionConfig, { kind: "qiedex_swap" }>) => `Swap at least $${a.minUsd} on QIEDex`,
  },
  qielend_supply: {
    label: "QIELend supply",
    partner: { name: "QIELend", url: "https://www.qielend.qie.digital/" },
    describe: (a: Extract<ActionConfig, { kind: "qielend_supply" }>) =>
      `Supply at least $${a.minUsd} of ${a.market} on QIELend`,
  },
  generic_event: {
    label: "Custom contract event",
    partner: { name: "", url: "" },
    describe: (a: Extract<ActionConfig, { kind: "generic_event" }>) => {
      const name = a.event.replace(/^event\s+/, "").split("(")[0];
      return `Trigger ${name} on ${a.contract.slice(0, 6)}…${a.contract.slice(-4)}`;
    },
  },
} as const;

export function describeAction(a: ActionConfig): string {
  switch (a.kind) {
    case "qiedex_swap":
      return ACTION_TEMPLATES.qiedex_swap.describe(a);
    case "qielend_supply":
      return ACTION_TEMPLATES.qielend_supply.describe(a);
    case "generic_event":
      return ACTION_TEMPLATES.generic_event.describe(a);
  }
}

export function parseMetadata(raw: string): CampaignMetadata | null {
  try {
    const m = JSON.parse(raw);
    if (m?.v !== 1 || typeof m.title !== "string" || !m.action?.kind) return null;
    return m as CampaignMetadata;
  } catch {
    return null;
  }
}

export enum Stage {
  COMPLETION = 0,
  RETENTION = 1,
}

/** EIP-712 typed data for UploraEscrow.claim. Must match CLAIM_TYPEHASH in the contract. */
export const CLAIM_TYPES = {
  Claim: [
    { name: "campaignId", type: "uint256" },
    { name: "user", type: "address" },
    { name: "stage", type: "uint8" },
    { name: "amount", type: "uint256" },
    { name: "deadline", type: "uint256" },
  ],
} as const;

export const claimDomain = (chainId: number, verifyingContract: Address) =>
  ({ name: "Uplora", version: "1", chainId, verifyingContract }) as const;

/** Must match UploraEscrow.CLAIM_GRACE. */
export const CLAIM_GRACE_SECONDS = 86_400;
