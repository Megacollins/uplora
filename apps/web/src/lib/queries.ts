"use client";

import { useQuery } from "@tanstack/react-query";
import type { CampaignMetadata } from "@uplora/shared";
import type { QuestStatus } from "@uplora/worker";

/** JSON shapes returned by /api (bigints arrive as strings). */
export type CampaignStatsJson = {
  funded: string;
  fees: string;
  deposited: string;
  paid: string;
  reserved: string;
  refunded: string;
  available: string;
  expenditure: string;
  completions: number;
  retained: number;
  retentionRate: number | null;
  costPerRetainedUser: string | null;
  slotsFilled: number | null;
  status: "scheduled" | "live" | "paused" | "ended";
};

export type CampaignJson = {
  id: string;
  owner: `0x${string}`;
  token: `0x${string}`;
  rewardPerUser: string;
  completionBps: number;
  startTime: number;
  endTime: number;
  retentionWindow: number;
  maxParticipants: number;
  actionConfigHash: string;
  metadata: CampaignMetadata | null;
  paused: boolean;
  createdTx: string;
  createdAt: number;
  createdBlock: string;
  stats: CampaignStatsJson;
};

export type ClaimJson = {
  campaignId: string;
  user: `0x${string}`;
  stage: 0 | 1;
  amount: string;
  txHash: string;
  blockNumber: string;
  timestamp: number;
};

export type FundJson = { campaignId: string; from: string; gross: string; fee: string; net: string; txHash: string; timestamp: number };

export class ApiError extends Error {
  constructor(
    message: string,
    public code?: string,
    public status?: number,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new ApiError("You appear to be offline. Check your connection.", "OFFLINE");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? "Something went wrong. Try again.", body.code, res.status);
  return body as T;
}

export function useCampaigns() {
  return useQuery({
    queryKey: ["campaigns"],
    queryFn: () => api<{ deployed: boolean; escrow?: string; campaigns: CampaignJson[] }>("/api/campaigns"),
    refetchInterval: 20_000,
  });
}

export function useCampaign(id: string | undefined) {
  return useQuery({
    queryKey: ["campaign", id],
    enabled: !!id,
    queryFn: () =>
      api<{ campaign: CampaignJson; claims: ClaimJson[]; funds: FundJson[]; refunds: { amount: string; txHash: string; timestamp: number }[] }>(
        `/api/campaigns/${id}`,
      ),
    refetchInterval: 15_000,
  });
}

const POLLING_STATES = new Set(["eligible", "verification_pending", "retention_waiting", "retention_period"]);

export function useQuestStatus(id: string | undefined, user: string | null) {
  return useQuery({
    queryKey: ["quest", id, user],
    enabled: !!id && !!user,
    queryFn: () => api<QuestStatus>(`/api/quests/${id}/status?user=${user}`),
    refetchInterval: (q) => {
      const s = q.state.data?.state;
      if (s === "verification_pending") return 4_000;
      return s && POLLING_STATES.has(s) ? 12_000 : false;
    },
  });
}

export type UserJson = {
  user: string;
  qieIdHolder: boolean | null;
  points: number;
  earned: string;
  claims: ClaimJson[];
  campaigns: CampaignJson[];
};

export function useUser(address: string | null) {
  return useQuery({
    queryKey: ["user", address],
    enabled: !!address,
    queryFn: () => api<UserJson>(`/api/users/${address}`),
    staleTime: 30_000,
  });
}

export type LeaderRowJson = { user: string; points: number; claims: number; retained: number; earned: string };

export function useLeaderboard() {
  return useQuery({
    queryKey: ["leaderboard"],
    queryFn: () => api<{ deployed: boolean; rows: LeaderRowJson[] }>("/api/leaderboard"),
    refetchInterval: 30_000,
  });
}

export type StatsJson = {
  deployed: boolean;
  campaigns?: number;
  activeCampaigns?: number;
  escrowBalance?: string | null;
  completions?: number;
  retained?: number;
  users?: number;
  rewardsPaid?: string;
  fees?: string;
  costPerRetainedUser?: string | null;
  partners?: { name: string; url: string }[];
};

export type ParticipantJson = {
  campaignId: string;
  user: string;
  dApp: string;
  completedAt: number;
  completionTx: string;
  returnedAt: number | null;
  returnTx: string | null;
  hoursAway: number | null;
  returnAmount: string | null;
  earned: string;
  qieId: boolean | null;
};
export type ReturnsJson = { deployed: boolean; participants?: ParticipantJson[]; feed?: ParticipantJson[]; total?: number };

/** Participants and return feed. Re-checks every 5s while `pollWhile(data)` is true, e.g. until a fresh claim is indexed. */
export function useReturns(campaignId?: string, opts: { pollWhile?: (d: ReturnsJson | undefined) => boolean } = {}) {
  return useQuery({
    queryKey: ["returns", campaignId ?? "all"],
    queryFn: () => api<ReturnsJson>(`/api/returns${campaignId ? `?campaign=${campaignId}` : ""}`),
    staleTime: 30_000,
    refetchInterval: (q) => (opts.pollWhile?.(q.state.data) ? 5_000 : false),
  });
}

export function useStats() {
  return useQuery({ queryKey: ["stats"], queryFn: () => api<StatsJson>("/api/stats"), staleTime: 60_000 });
}
