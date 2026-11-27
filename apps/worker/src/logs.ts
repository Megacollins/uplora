import type { Log, PublicClient } from "viem";
import { QIE_MAINNET } from "@uplora/shared";

const RANGE = BigInt(QIE_MAINNET.maxLogRange - 1);

/**
 * eth_getLogs over any range, split into chunks the QIE RPC accepts (max 10,000 blocks).
 * Runs a few chunks in parallel and returns logs in block order.
 */
export async function getLogsChunked(
  client: PublicClient,
  params: { address?: `0x${string}` | `0x${string}`[]; topics?: (`0x${string}` | `0x${string}`[] | null)[] },
  fromBlock: bigint,
  toBlock: bigint,
  concurrency = 4,
): Promise<Log[]> {
  if (toBlock < fromBlock) return [];
  const ranges: [bigint, bigint][] = [];
  for (let s = fromBlock; s <= toBlock; s += RANGE + 1n) {
    ranges.push([s, s + RANGE > toBlock ? toBlock : s + RANGE]);
  }
  const out: Log[][] = new Array(ranges.length);
  let next = 0;
  async function worker() {
    while (next < ranges.length) {
      const i = next++;
      const [a, b] = ranges[i];
      out[i] = (await client.request({
        method: "eth_getLogs",
        params: [
          {
            address: params.address,
            topics: params.topics as never,
            fromBlock: `0x${a.toString(16)}`,
            toBlock: `0x${b.toString(16)}`,
          },
        ],
      })) as unknown as Log[];
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, ranges.length) }, worker));
  return out.flat().map((l) => ({
    ...l,
    blockNumber: BigInt(l.blockNumber as unknown as string),
    logIndex: Number(l.logIndex as unknown as string),
  })) as Log[];
}

type LogCacheEntry = { from: bigint; to: bigint; logs: Log[]; pending?: Promise<void> };
const logCache = new Map<string, LogCacheEntry>();

/**
 * Like getLogsChunked, but keeps the logs in memory per filter and only fetches new blocks on later calls.
 * Used for event streams every user check shares (all QIEDex swaps, all QIELend mints), so a hundred
 * users checking the same campaign cost one scan, not a hundred.
 */
export async function getLogsCached(
  client: PublicClient,
  params: { address?: `0x${string}` | `0x${string}`[]; topics?: (`0x${string}` | `0x${string}`[] | null)[] },
  fromBlock: bigint,
  toBlock: bigint,
): Promise<Log[]> {
  const key = JSON.stringify(params).toLowerCase();
  let e = logCache.get(key);
  if (e?.pending) await e.pending;
  e = logCache.get(key);
  if (!e || fromBlock < e.from) {
    const entry: LogCacheEntry = { from: fromBlock, to: fromBlock - 1n, logs: [] };
    logCache.set(key, entry);
    e = entry;
  }
  if (toBlock > e.to) {
    const entry = e;
    entry.pending = (async () => {
      const fresh = await getLogsChunked(client, params, entry.to + 1n, toBlock, 8);
      entry.logs.push(...fresh);
      entry.to = toBlock;
    })().finally(() => {
      entry.pending = undefined;
    });
    await entry.pending;
  }
  return e.logs.filter((l) => l.blockNumber! >= fromBlock && l.blockNumber! <= toBlock);
}

const tsCache = new Map<bigint, number>();

export async function blockTimestamp(client: PublicClient, block: bigint): Promise<number> {
  const hit = tsCache.get(block);
  if (hit !== undefined) return hit;
  const b = await client.getBlock({ blockNumber: block });
  const ts = Number(b.timestamp);
  tsCache.set(block, ts);
  return ts;
}

/** First block with timestamp >= ts (binary search, ~20 RPC calls worst case, cached). */
export async function blockAtOrAfter(client: PublicClient, ts: number, latest: bigint): Promise<bigint> {
  if ((await blockTimestamp(client, latest)) < ts) return latest + 1n;
  let lo = 1n;
  let hi = latest;
  // narrow the start with the average block time to save calls
  const latestTs = await blockTimestamp(client, latest);
  const guess = latest - BigInt(Math.max(0, Math.floor(((latestTs - ts) * 1000) / QIE_MAINNET.avgBlockTimeMs)));
  const probe = guess > 1n ? guess : 1n;
  if ((await blockTimestamp(client, probe)) >= ts) hi = probe;
  else lo = probe;
  while (lo < hi) {
    const mid = (lo + hi) / 2n;
    if ((await blockTimestamp(client, mid)) >= ts) hi = mid;
    else lo = mid + 1n;
  }
  return lo;
}
