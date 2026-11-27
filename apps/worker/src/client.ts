import { createPublicClient, defineChain, fallback, http, type PublicClient } from "viem";
import { QIE_MAINNET } from "@uplora/shared";

export const qie = defineChain({
  id: QIE_MAINNET.id,
  name: QIE_MAINNET.name,
  nativeCurrency: QIE_MAINNET.nativeCurrency,
  rpcUrls: { default: { http: [...QIE_MAINNET.rpcUrls] } },
  blockExplorers: { default: { name: QIE_MAINNET.explorer.name, url: QIE_MAINNET.explorer.url } },
});

let _client: PublicClient | null = null;

/** Public client that rotates across all five QIE mainnet RPCs. */
export function getClient(): PublicClient {
  if (_client) return _client;
  const env = process.env.QIE_RPC_URL;
  // QIE_RPC_ONLY=1 pins the client to QIE_RPC_URL (used by the local fork test so it never falls back to mainnet)
  const urls = env ? (process.env.QIE_RPC_ONLY === "1" ? [env] : [env, ...QIE_MAINNET.rpcUrls]) : [...QIE_MAINNET.rpcUrls];
  _client = createPublicClient({
    chain: qie,
    transport: fallback(urls.map((u) => http(u, { timeout: 15_000, retryCount: 1 })), { rank: false }),
    batch: { multicall: false },
  }) as PublicClient;
  return _client;
}

/** Blocks to wait before trusting a log. QIE (CometBFT) has single-block finality; 2 adds margin. */
export const CONFIRMATIONS = 2n;
