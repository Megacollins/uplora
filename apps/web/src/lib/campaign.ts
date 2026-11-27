import { describeAction, partnerVerification } from "@uplora/shared";
import type { CampaignJson } from "./queries";
import { fmtDuration, fmtToken } from "./format";

export function splitAmounts(c: Pick<CampaignJson, "rewardPerUser" | "completionBps">) {
  const reward = BigInt(c.rewardPerUser);
  const completion = (reward * BigInt(c.completionBps)) / 10_000n;
  return { reward, completion, retention: reward - completion };
}

export function campaignView(c: CampaignJson, now = Math.floor(Date.now() / 1000)) {
  const { reward, completion, retention } = splitAmounts(c);
  const m = c.metadata!;
  const partner = partnerVerification(m.partner.url);
  const slotsLeft = c.maxParticipants ? Math.max(0, c.maxParticipants - c.stats.completions) : null;
  const budgetLeftUsers = reward > 0n ? Number(BigInt(c.stats.available) / reward) : 0;
  const exhausted = budgetLeftUsers === 0 || slotsLeft === 0;
  const status = c.stats.status === "live" && exhausted ? "full" : c.stats.status;
  return {
    id: c.id,
    title: m.title,
    description: m.description,
    category: m.category,
    partnerName: m.partner.name,
    partnerUrl: m.partner.url,
    partnerVerified: partner.verified,
    partnerHost: partner.host,
    action: describeAction(m.action),
    reward: fmtToken(reward),
    completion: fmtToken(completion),
    retention: fmtToken(retention),
    completionPct: c.completionBps / 100,
    retentionWindow: fmtDuration(c.retentionWindow),
    requiresQieId: m.eligibility.requireQieId,
    minTxCount: m.eligibility.minTxCount,
    timeLeft: now < c.startTime ? `Starts in ${fmtDuration(c.startTime - now)}` : now < c.endTime ? `${fmtDuration(c.endTime - now)} left` : "Ended",
    endsSoon: now < c.endTime && c.endTime - now < 2 * 86400,
    status: status as "scheduled" | "live" | "paused" | "ended" | "full",
    slotsLeft,
    budgetLeftUsers,
    rewardNumber: Number(reward) / 1e6,
  };
}

export const STATUS_LABEL: Record<string, { label: string; tone: "success" | "pending" | "neutral" | "danger" | "brand" }> = {
  live: { label: "Live", tone: "success" },
  scheduled: { label: "Scheduled", tone: "brand" },
  paused: { label: "Paused", tone: "pending" },
  full: { label: "Budget filled", tone: "neutral" },
  ended: { label: "Ended", tone: "neutral" },
};
