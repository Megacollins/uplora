/**
 * QIE mainnet configuration.
 * Every value here was checked against the live chain on 2026-11-27
 * (see FEASIBILITY.md for how each one was verified).
 */
export const QIE_MAINNET = {
  id: 1990,
  hexId: "0x7c6",
  name: "QIE Blockchain Mainnet",
  nativeCurrency: { name: "QIE", symbol: "QIE", decimals: 18 },
  rpcUrls: [
    "https://rpc1mainnet.qie.digital",
    "https://rpc2mainnet.qie.digital",
    "https://rpc3mainnet.qie.digital",
    "https://rpc4mainnet.qie.digital",
    "https://rpc5mainnet.qie.digital",
  ],
  explorer: {
    name: "QIE Explorer",
    url: "https://mainnet.qie.digital",
    /** Blockscout v2 REST API */
    apiUrl: "https://mainnet.qie.digital/api/v2",
  },
  /** eth_getLogs rejects ranges wider than this ("maximum [from, to] blocks distance: 10000"). */
  maxLogRange: 10_000,
  /** Observed average block time from the explorer stats endpoint. */
  avgBlockTimeMs: 3_600,
} as const;

/** EIP-6963 reverse-DNS id announced by QIE Wallet (per docs.qie.digital wallet guide). */
export const QIE_WALLET_RDNS = "me.qiewallet";

export const explorerTx = (hash: string) => `${QIE_MAINNET.explorer.url}/tx/${hash}`;
export const explorerAddress = (addr: string) => `${QIE_MAINNET.explorer.url}/address/${addr}`;
