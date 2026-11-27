import { getAddress, type PublicClient } from "viem";
import { ADDRESSES, aggregatorV3Abi, cTokenAbi } from "@uplora/shared";

type Feed = `0x${string}`;

/** Oracle feed per token. Underlying addresses for WETH/WBNB come from the QIELend markets at runtime. */
async function feedFor(client: PublicClient, token: `0x${string}`): Promise<Feed | "stable" | null> {
  const t = getAddress(token);
  if (t === getAddress(ADDRESSES.QUSDC)) return "stable";
  if (t === getAddress(ADDRESSES.WQIE)) return ADDRESSES.ORACLE.QIE_USD;
  const u = await lendUnderlyings(client);
  if (u.WETH && t === u.WETH) return ADDRESSES.ORACLE.ETH_USD;
  if (u.WBNB && t === u.WBNB) return ADDRESSES.ORACLE.BNB_USD;
  return null;
}

let underlyings: Promise<Record<string, `0x${string}`>> | null = null;
export function lendUnderlyings(client: PublicClient) {
  underlyings ??= (async () => {
    const out: Record<string, `0x${string}`> = {};
    for (const [k, market] of Object.entries(ADDRESSES.QIELEND_MARKETS)) {
      try {
        out[k] = getAddress(await client.readContract({ address: market, abi: cTokenAbi, functionName: "underlying" }));
      } catch {
        /* market without underlying() */
      }
    }
    return out;
  })();
  return underlyings;
}

const priceCache = new Map<string, { usd: number; at: number }>();
/** Oracle price older than this is treated as unavailable. QIE/USD updates every few hours (deviation-driven), BTC every ~25 min. */
const MAX_STALENESS_S = 24 * 60 * 60;

export async function oraclePrice(client: PublicClient, feed: Feed): Promise<number | null> {
  const c = priceCache.get(feed);
  if (c && Date.now() - c.at < 60_000) return c.usd;
  const [, answer, , updatedAt] = await client.readContract({ address: feed, abi: aggregatorV3Abi, functionName: "latestRoundData" });
  if (answer <= 0n || Date.now() / 1000 - Number(updatedAt) > MAX_STALENESS_S) return null;
  const usd = Number(answer) / 1e8;
  priceCache.set(feed, { usd, at: Date.now() });
  return usd;
}

const decimalsCache = new Map<string, number>();
async function decimals(client: PublicClient, token: `0x${string}`) {
  const k = token.toLowerCase();
  if (!decimalsCache.has(k)) {
    const d = await client.readContract({
      address: token,
      abi: [{ type: "function", name: "decimals", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] }] as const,
      functionName: "decimals",
    });
    decimalsCache.set(k, Number(d));
  }
  return decimalsCache.get(k)!;
}

/** USD value of a raw token amount, or null when the token has no supported price source. */
export async function usdValue(client: PublicClient, token: `0x${string}`, raw: bigint): Promise<number | null> {
  const feed = await feedFor(client, token);
  if (!feed) return null;
  const amount = Number(raw) / 10 ** (await decimals(client, token));
  if (feed === "stable") return amount;
  const p = await oraclePrice(client, feed);
  return p === null ? null : amount * p;
}
