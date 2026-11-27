/**
 * Manual check against QIE mainnet:
 *   npm run check -w apps/worker -- swaps <user> <days>
 *   npm run check -w apps/worker -- supply <user> <market> <days>
 */
import { getClient } from "./client";
import { findQualifyingActions } from "./actions";

const [cmd, user, a, b] = process.argv.slice(2);
const client = getClient();
const latest = await client.getBlockNumber();
const days = Number(cmd === "supply" ? b : a) || 3;
const from = latest - BigInt(Math.floor((days * 86400) / 3.6));
const action =
  cmd === "supply"
    ? ({ kind: "qielend_supply", market: a, minUsd: 0 } as const)
    : ({ kind: "qiedex_swap", minUsd: 0 } as const);
const t = Date.now();
const found = await findQualifyingActions(client, action as never, user as `0x${string}`, from, latest);
console.log(`${found.length} matches in ${days}d (${Date.now() - t} ms)`);
for (const f of found) console.log(f.blockNumber, new Date(f.timestamp * 1000).toISOString(), f.usd?.toFixed(4), f.txHash);
const t2 = Date.now();
const again = await findQualifyingActions(client, action as never, "0x000000000000000000000000000000000000dEaD", from, latest);
console.log(`second user (cache warm): ${again.length} matches in ${Date.now() - t2} ms`);
