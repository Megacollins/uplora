import {
  decodeEventLog,
  encodeEventTopics,
  getAddress,
  pad,
  parseAbiItem,
  type AbiEvent,
  type Log,
  type PublicClient,
} from "viem";
import { ADDRESSES, cTokenAbi, v2FactoryAbi, v2PairAbi, type ActionConfig, type Address } from "@uplora/shared";
import { blockTimestamp, getLogsCached, getLogsChunked } from "./logs";
import { lendUnderlyings, usdValue } from "./prices";

export type MatchedAction = {
  txHash: `0x${string}`;
  blockNumber: bigint;
  timestamp: number;
  /** USD value when it could be priced, else null (raw value for generic events goes in `raw`). */
  usd: number | null;
  raw?: string;
};

// ---------------------------------------------------------------- QIEDex

let pairsPromise: Promise<{ pair: Address; token0: Address; token1: Address }[]> | null = null;
let pairsAt = 0;

/** All QIEDex pairs from the factory (refreshed every 10 minutes). */
export function dexPairs(client: PublicClient) {
  if (!pairsPromise || Date.now() - pairsAt > 600_000) {
    pairsAt = Date.now();
    pairsPromise = (async () => {
      const n = await client.readContract({ address: ADDRESSES.QIEDEX_FACTORY, abi: v2FactoryAbi, functionName: "allPairsLength" });
      return Promise.all(
        Array.from({ length: Number(n) }, async (_, i) => {
          const pair = await client.readContract({ address: ADDRESSES.QIEDEX_FACTORY, abi: v2FactoryAbi, functionName: "allPairs", args: [BigInt(i)] });
          const [token0, token1] = await Promise.all([
            client.readContract({ address: pair, abi: v2PairAbi, functionName: "token0" }),
            client.readContract({ address: pair, abi: v2PairAbi, functionName: "token1" }),
          ]);
          return { pair: getAddress(pair), token0: getAddress(token0), token1: getAddress(token1) };
        }),
      );
    })();
  }
  return pairsPromise;
}

const SWAP_TOPIC = encodeEventTopics({ abi: v2PairAbi, eventName: "Swap" })[0];

async function txFrom(client: PublicClient, hash: `0x${string}`) {
  const tx = await client.getTransaction({ hash });
  return getAddress(tx.from);
}

/**
 * Swaps where the user is the recipient (`to`), or where the router received the output
 * (swaps to native QIE) and the user sent the transaction.
 */
async function findSwaps(
  client: PublicClient,
  a: Extract<ActionConfig, { kind: "qiedex_swap" }>,
  user: Address,
  from: bigint,
  to: bigint,
): Promise<MatchedAction[]> {
  let pairs = await dexPairs(client);
  if (a.token) {
    const t = getAddress(a.token);
    pairs = pairs.filter((p) => p.token0 === t || p.token1 === t);
  }
  if (pairs.length === 0) return [];
  const byPair = new Map(pairs.map((p) => [p.pair, p]));
  const addresses = pairs.map((p) => p.pair);
  const userTopic = pad(user.toLowerCase() as `0x${string}`);
  const routerTopic = pad(ADDRESSES.QIEDEX_ROUTER.toLowerCase() as `0x${string}`);

  // all swaps on QIEDex are few (dozens a week), so cache the full stream and filter per user in memory
  const all = await getLogsCached(client, { address: (await dexPairs(client)).map((p) => p.pair), topics: [SWAP_TOPIC] }, from, to);
  const addrSet = new Set(addresses.map((a) => a.toLowerCase()));
  const logs = all.filter(
    (l) => addrSet.has(l.address.toLowerCase()) && (l.topics[2]?.toLowerCase() === userTopic || l.topics[2]?.toLowerCase() === routerTopic),
  );

  // one swap tx can emit several Swap logs (multi-hop); value it once, by its first log
  const seen = new Set<string>();
  const out: MatchedAction[] = [];
  for (const log of logs) {
    if (seen.has(log.transactionHash!)) continue;
    const recipient = getAddress(`0x${log.topics[2]!.slice(26)}`);
    if (recipient !== user && (await txFrom(client, log.transactionHash!)) !== user) continue;
    seen.add(log.transactionHash!);

    const p = byPair.get(getAddress(log.address))!;
    const { args } = decodeEventLog({ abi: v2PairAbi, data: log.data, topics: log.topics as never });
    const [tokenIn, amountIn, tokenOut, amountOut] =
      args.amount0In > 0n ? [p.token0, args.amount0In, p.token1, args.amount1Out] : [p.token1, args.amount1In, p.token0, args.amount0Out];
    const usd = (await usdValue(client, tokenIn, amountIn)) ?? (await usdValue(client, tokenOut, amountOut));
    out.push({ txHash: log.transactionHash!, blockNumber: log.blockNumber!, timestamp: await blockTimestamp(client, log.blockNumber!), usd });
  }
  return out;
}

// ---------------------------------------------------------------- QIELend

async function findSupplies(
  client: PublicClient,
  a: Extract<ActionConfig, { kind: "qielend_supply" }>,
  user: Address,
  from: bigint,
  to: bigint,
): Promise<MatchedAction[]> {
  const market = ADDRESSES.QIELEND_MARKETS[a.market];
  const topic = encodeEventTopics({ abi: cTokenAbi, eventName: "Mint" })[0];
  // minter is not indexed, so filter after decoding
  const logs = await getLogsCached(client, { address: market, topics: [topic] }, from, to);
  const underlying = (await lendUnderlyings(client))[a.market];
  const out: MatchedAction[] = [];
  for (const log of logs) {
    const { args } = decodeEventLog({ abi: cTokenAbi, data: log.data, topics: log.topics as never });
    if (getAddress(args.minter) !== user) continue;
    const usd = underlying ? await usdValue(client, underlying, args.mintAmount) : null;
    out.push({ txHash: log.transactionHash!, blockNumber: log.blockNumber!, timestamp: await blockTimestamp(client, log.blockNumber!), usd });
  }
  return out;
}

// ---------------------------------------------------------------- Generic event

async function findGeneric(
  client: PublicClient,
  a: Extract<ActionConfig, { kind: "generic_event" }>,
  user: Address,
  from: bigint,
  to: bigint,
): Promise<MatchedAction[]> {
  const event = parseAbiItem(a.event) as AbiEvent;
  if (event.type !== "event") throw new Error("Not an event signature");
  const topic0 = encodeEventTopics({ abi: [event], eventName: event.name } as never)[0] as `0x${string}`;

  // if the user argument is indexed, filter on it at the RPC
  const topics: (`0x${string}` | null)[] = [topic0];
  const indexed = event.inputs.filter((i) => i.indexed);
  const userIdx = indexed.findIndex((i) => i.name === a.userArg);
  if (userIdx >= 0) {
    for (let i = 0; i < userIdx; i++) topics.push(null);
    topics.push(pad(user.toLowerCase() as `0x${string}`));
  }

  const logs: Log[] = await getLogsChunked(client, { address: getAddress(a.contract), topics }, from, to);
  const out: MatchedAction[] = [];
  for (const log of logs) {
    const { args } = decodeEventLog({ abi: [event], data: log.data, topics: log.topics as never }) as unknown as {
      args: Record<string, unknown>;
    };
    const who = a.userArg === "tx.from" ? await txFrom(client, log.transactionHash!) : getAddress(String(args[a.userArg]));
    if (who !== user) continue;
    let raw: string | undefined;
    if (a.valueArg) {
      const v = BigInt(String(args[a.valueArg] ?? 0));
      if (a.minValue && v < BigInt(a.minValue)) continue;
      raw = v.toString();
    }
    out.push({ txHash: log.transactionHash!, blockNumber: log.blockNumber!, timestamp: await blockTimestamp(client, log.blockNumber!), usd: null, raw });
  }
  return out;
}

/** Every action by `user` in [from, to] that satisfies the campaign's action config, oldest first. */
export async function findQualifyingActions(
  client: PublicClient,
  action: ActionConfig,
  user: Address,
  from: bigint,
  to: bigint,
): Promise<MatchedAction[]> {
  const u = getAddress(user);
  let found: MatchedAction[];
  switch (action.kind) {
    case "qiedex_swap":
      found = (await findSwaps(client, action, u, from, to)).filter((m) => m.usd !== null && m.usd >= action.minUsd);
      break;
    case "qielend_supply":
      found = (await findSupplies(client, action, u, from, to)).filter((m) => m.usd !== null && m.usd >= action.minUsd);
      break;
    case "generic_event":
      found = await findGeneric(client, action, u, from, to);
      break;
  }
  return found.sort((x, y) => (x.blockNumber < y.blockNumber ? -1 : x.blockNumber > y.blockNumber ? 1 : 0));
}
