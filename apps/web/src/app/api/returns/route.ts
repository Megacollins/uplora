import { ADDRESSES, erc721BalanceAbi } from "@uplora/shared";
import { participants, returnFeed, type Participant } from "@uplora/worker";
import { client, errorResponse, json, loadIndex } from "@/lib/server";

export const dynamic = "force-dynamic";

const MAX_ARCS = 120;
const qieIdCache = new Map<string, { at: number; v: boolean | null }>();

/** QIE ID holder flag (registry balanceOf > 0), cached for 10 minutes. null when the read fails. */
async function qieIdHolder(user: string): Promise<boolean | null> {
  const hit = qieIdCache.get(user);
  if (hit && Date.now() - hit.at < 600_000) return hit.v;
  const v = await client()
    .readContract({ address: ADDRESSES.QIE_ID_REGISTRY, abi: erc721BalanceAbi, functionName: "balanceOf", args: [user as `0x${string}`] })
    .then((b) => b > 0n)
    .catch(() => null);
  qieIdCache.set(user, { at: Date.now(), v });
  return v;
}

/**
 * Participants (one per completion claim) and the return feed (retention claims only), from escrow events.
 * `?campaign=<id>` limits both to one campaign.
 */
export async function GET(req: Request) {
  try {
    const index = await loadIndex();
    if (!index) return json({ deployed: false });
    const raw = new URL(req.url).searchParams.get("campaign");
    const id = raw && /^\d+$/.test(raw) ? BigInt(raw) : undefined;
    const all = participants(index, id);
    const list = all.slice(0, MAX_ARCS);
    const feed = id === undefined ? returnFeed(index) : all.filter((p) => p.returnedAt !== null).slice(0, 20);
    const users = [...new Set([...list, ...feed].map((p) => p.user))];
    const flags = new Map(await Promise.all(users.map(async (u) => [u, await qieIdHolder(u)] as const)));
    const withId = (p: Participant) => ({ ...p, qieId: flags.get(p.user) ?? null });
    return json({ deployed: true, total: all.length, participants: list.map(withId), feed: feed.map(withId) }, id === undefined ? { cache: 30 } : undefined);
  } catch (e) {
    return errorResponse(e);
  }
}
