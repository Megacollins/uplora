import type { Address } from "@uplora/shared";
import type { getIndex } from "./escrowIndex";

type Index = NonNullable<Awaited<ReturnType<typeof getIndex>>>;

/**
 * One participant in one campaign, derived only from RewardClaimed events.
 * A participant exists once they claimed the completion share; they "returned" once they claimed the retention share.
 * `hoursAway` is the time between those two claims (both confirmed on-chain).
 */
export type Participant = {
  campaignId: string;
  user: Address;
  dApp: string;
  completedAt: number;
  completionTx: `0x${string}`;
  returnedAt: number | null;
  returnTx: `0x${string}` | null;
  hoursAway: number | null;
  returnAmount: string | null;
  earned: string;
};

export function participants(index: Index, campaignId?: bigint): Participant[] {
  const byKey = new Map<string, Participant>();
  const claims = campaignId === undefined ? index.claims : index.claims.filter((c) => c.campaignId === campaignId);
  // stage 0 always lands before stage 1 for the same user and campaign (the contract enforces it)
  for (const c of claims) {
    const key = `${c.campaignId}:${c.user}`;
    if (c.stage === 0) {
      const camp = index.campaigns.get(c.campaignId.toString());
      byKey.set(key, {
        campaignId: c.campaignId.toString(),
        user: c.user,
        dApp: camp?.metadata?.partner.name ?? `Campaign #${c.campaignId}`,
        completedAt: c.timestamp,
        completionTx: c.txHash,
        returnedAt: null,
        returnTx: null,
        hoursAway: null,
        returnAmount: null,
        earned: c.amount.toString(),
      });
    } else {
      const p = byKey.get(key);
      if (!p) continue;
      p.returnedAt = c.timestamp;
      p.returnTx = c.txHash;
      p.hoursAway = Math.max(0, Math.round((c.timestamp - p.completedAt) / 3600));
      p.returnAmount = c.amount.toString();
      p.earned = (BigInt(p.earned) + c.amount).toString();
    }
  }
  return [...byKey.values()].sort((a, b) => b.completedAt - a.completedAt);
}

/** Return events only (retention claims), newest first. Never includes plain completions. */
export function returnFeed(index: Index, limit = 20): Participant[] {
  return participants(index)
    .filter((p) => p.returnedAt !== null)
    .sort((a, b) => b.returnedAt! - a.returnedAt!)
    .slice(0, limit);
}
