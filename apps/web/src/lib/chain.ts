import { createPublicClient, defineChain, fallback, http } from "viem";
import { QIE_MAINNET } from "@uplora/shared";

export const qie = defineChain({
  id: QIE_MAINNET.id,
  name: QIE_MAINNET.name,
  nativeCurrency: QIE_MAINNET.nativeCurrency,
  rpcUrls: { default: { http: [...QIE_MAINNET.rpcUrls] } },
  blockExplorers: { default: { name: QIE_MAINNET.explorer.name, url: QIE_MAINNET.explorer.url } },
});

/** Browser-side client for reads like balances and allowances. */
export const publicClient = createPublicClient({
  chain: qie,
  transport: fallback(QIE_MAINNET.rpcUrls.map((u) => http(u, { timeout: 12_000 }))),
});

export const ESCROW_ADDRESS = (process.env.NEXT_PUBLIC_ESCROW_ADDRESS || null) as `0x${string}` | null;
