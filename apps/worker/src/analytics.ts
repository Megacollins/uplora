import { CLAIM_GRACE_SECONDS, pointsFor, type Address } from "@uplora/shared";
import type { IndexedCampaign } from "./escrowIndex";
import type { getIndex } from "./escrowIndex";

type Index = NonNullable<Awaited<ReturnType<typeof getIndex>>>;

export type CampaignStats = {
  funded: string; // gross put in, incl. fee
  fees: string;
  deposited: string; // net of fee
  paid: string; // rewards transferred to users
  reserved: string; // owed to users who completed but have not returned yet
  refunded: string;
  available: string; // can still fund new completions, or be refunded after the campaign
  expenditure: string; // paid + fees
  completions: number;
  retained: number;
  retentionRate: number | null;
  costPerRetainedUser: string | null;
  slotsFilled: number | null; // completions / maxParticipants when capped
  status: "scheduled" | "live" | "paused" | "ended";
};

export function campaignStats(index: Index, c: IndexedCampaign, now = Math.floor(Date.now() / 1000)): CampaignStats {
  const id = c.id;
  const funds = index.funds.filter((f) => f.campaignId === id);
  const claims = index.claims.filter((x) => x.campaignId === id);
  const refunds = index.refunds.filter((r) => r.campaignId === id);
  const sum = (xs: bigint[]) => xs.reduce((a, b) => a + b, 0n);

  const funded = sum(funds.map((f) => f.gross));
  const fees = sum(funds.map((f) => f.fee));
  const deposited = sum(funds.map((f) => f.net));
  const paid = sum(claims.map((x) => x.amount));
  const refunded = sum(refunds.map((r) => r.amount));
  const completions = claims.filter((x) => x.stage === 0).length;
  const retained = claims.filter((x) => x.stage === 1).length;
  const retentionAmount = c.rewardPerUser - (c.rewardPerUser * BigInt(c.completionBps)) / 10_000n;
  const reserveOpen = now < c.endTime + c.retentionWindow + CLAIM_GRACE_SECONDS || refunded === 0n;
  const reserved = reserveOpen ? BigInt(completions - retained) * retentionAmount : 0n;
  const available = deposited - paid - reserved - refunded;
  const expenditure = paid + fees;

  return {
    funded: funded.toString(),
    fees: fees.toString(),
    deposited: deposited.toString(),
    paid: paid.toString(),
    reserved: reserved.toString(),
    refunded: refunded.toString(),
    available: (available < 0n ? 0n : available).toString(),
    expenditure: expenditure.toString(),
    completions,
    retained,
    retentionRate: completions ? retained / completions : null,
    costPerRetainedUser: retained ? (expenditure / BigInt(retained)).toString() : null,
    slotsFilled: c.maxParticipants ? completions / c.maxParticipants : null,
    status: c.paused ? "paused" : now < c.startTime ? "scheduled" : now > c.endTime ? "ended" : "live",
  };
}

export type LeaderRow = { user: Address; points: number; claims: number; retained: number; earned: string };

/** Points from verified RewardClaimed events. Token units assume 6-decimal QUSDC. */
export function leaderboard(index: Index, decimals = 6): LeaderRow[] {
  const rows = new Map<Address, LeaderRow>();
  for (const c of index.claims) {
    const r = rows.get(c.user) ?? { user: c.user, points: 0, claims: 0, retained: 0, earned: "0" };
    const units = Number(c.amount) / 10 ** decimals;
    r.points += pointsFor(c.stage, units);
    r.claims += 1;
    if (c.stage === 1) r.retained += 1;
    r.earned = (BigInt(r.earned) + c.amount).toString();
    rows.set(c.user, r);
  }
  return [...rows.values()].map((r) => ({ ...r, points: Math.round(r.points * 100) / 100 })).sort((a, b) => b.points - a.points);
}
