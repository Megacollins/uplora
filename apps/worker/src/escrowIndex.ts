import { decodeEventLog, getAddress, type PublicClient } from "viem";
import { DEPLOYMENT, parseMetadata, uploraEscrowAbi, type Address, type CampaignMetadata } from "@uplora/shared";
import { CONFIRMATIONS } from "./client";
import { blockTimestamp, getLogsChunked } from "./logs";

/**
 * In-memory index of every UploraEscrow event, synced incrementally from the deploy block.
 * All campaign lists, histories, leaderboards and analytics are derived from these events,
 * so nothing shown in the app is stored or computed anywhere the chain cannot confirm.
 */

export type ClaimEvent = {
  campaignId: bigint;
  user: Address;
  stage: 0 | 1;
  amount: bigint;
  txHash: `0x${string}`;
  blockNumber: bigint;
  timestamp: number;
};

export type FundEvent = { campaignId: bigint; from: Address; gross: bigint; fee: bigint; net: bigint; txHash: `0x${string}`; timestamp: number };
export type RefundEvent = { campaignId: bigint; amount: bigint; txHash: `0x${string}`; timestamp: number };

export type IndexedCampaign = {
  id: bigint;
  owner: Address;
  token: Address;
  rewardPerUser: bigint;
  completionBps: number;
  startTime: number;
  endTime: number;
  retentionWindow: number;
  maxParticipants: number;
  actionConfigHash: `0x${string}`;
  metadata: CampaignMetadata | null;
  paused: boolean;
  createdTx: `0x${string}`;
  createdAt: number;
  createdBlock: bigint;
};

type State = {
  escrow: Address;
  syncedTo: bigint;
  campaigns: Map<string, IndexedCampaign>;
  claims: ClaimEvent[];
  funds: FundEvent[];
  refunds: RefundEvent[];
};

let state: State | null = null;
let syncing: Promise<State> | null = null;
let lastSync = 0;

export function escrowAddress(): Address | null {
  const env = process.env.NEXT_PUBLIC_ESCROW_ADDRESS;
  return (env ? getAddress(env) : DEPLOYMENT.escrow) ?? null;
}

function deployBlock(): bigint {
  const env = process.env.NEXT_PUBLIC_ESCROW_DEPLOY_BLOCK;
  return env ? BigInt(env) : DEPLOYMENT.deployBlock;
}

/** Sync (at most every `maxAgeMs`) and return the index. Concurrent callers share one sync. */
export async function getIndex(client: PublicClient, maxAgeMs = 8_000): Promise<State | null> {
  const escrow = escrowAddress();
  if (!escrow) return null;
  if (state && Date.now() - lastSync < maxAgeMs) return state;
  syncing ??= sync(client, escrow).finally(() => {
    syncing = null;
  });
  return syncing;
}

async function sync(client: PublicClient, escrow: Address): Promise<State> {
  if (!state || state.escrow !== escrow) {
    state = { escrow, syncedTo: deployBlock() - 1n, campaigns: new Map(), claims: [], funds: [], refunds: [] };
  }
  const head = (await client.getBlockNumber({ cacheTime: 0 })) - CONFIRMATIONS;
  if (head <= state.syncedTo) {
    lastSync = Date.now();
    return state;
  }
  const logs = await getLogsChunked(client, { address: escrow }, state.syncedTo + 1n, head);
  logs.sort((a, b) => (a.blockNumber! === b.blockNumber! ? a.logIndex! - b.logIndex! : a.blockNumber! < b.blockNumber! ? -1 : 1));

  for (const log of logs) {
    let ev;
    try {
      ev = decodeEventLog({ abi: uploraEscrowAbi, data: log.data, topics: log.topics as never });
    } catch {
      continue;
    }
    const ts = await blockTimestamp(client, log.blockNumber!);
    const tx = log.transactionHash!;
    const a = ev.args as Record<string, unknown>;
    switch (ev.eventName) {
      case "CampaignCreated": {
        const id = a.campaignId as bigint;
        state.campaigns.set(id.toString(), {
          id,
          owner: getAddress(a.owner as string),
          token: getAddress(a.token as string),
          rewardPerUser: a.rewardPerUser as bigint,
          completionBps: Number(a.completionBps),
          startTime: Number(a.startTime),
          endTime: Number(a.endTime),
          retentionWindow: Number(a.retentionWindow),
          maxParticipants: Number(a.maxParticipants),
          actionConfigHash: a.actionConfigHash as `0x${string}`,
          metadata: parseMetadata(a.metadata as string),
          paused: false,
          createdTx: tx,
          createdAt: ts,
          createdBlock: log.blockNumber!,
        });
        break;
      }
      case "CampaignMetadataUpdated": {
        const c = state.campaigns.get(String(a.campaignId));
        if (c) {
          c.metadata = parseMetadata(a.metadata as string);
          c.actionConfigHash = a.actionConfigHash as `0x${string}`;
        }
        break;
      }
      case "CampaignPaused": {
        const c = state.campaigns.get(String(a.campaignId));
        if (c) c.paused = a.paused as boolean;
        break;
      }
      case "CampaignEnded": {
        const c = state.campaigns.get(String(a.campaignId));
        if (c) c.endTime = Number(a.endTime);
        break;
      }
      case "CampaignExtended": {
        const c = state.campaigns.get(String(a.campaignId));
        if (c) {
          c.endTime = Number(a.endTime);
          c.maxParticipants = Number(a.maxParticipants);
        }
        break;
      }
      case "CampaignFunded":
        state.funds.push({
          campaignId: a.campaignId as bigint,
          from: getAddress(a.from as string),
          gross: a.gross as bigint,
          fee: a.fee as bigint,
          net: a.net as bigint,
          txHash: tx,
          timestamp: ts,
        });
        break;
      case "RewardClaimed":
        state.claims.push({
          campaignId: a.campaignId as bigint,
          user: getAddress(a.user as string),
          stage: Number(a.stage) as 0 | 1,
          amount: a.amount as bigint,
          txHash: tx,
          blockNumber: log.blockNumber!,
          timestamp: ts,
        });
        break;
      case "Refunded":
        state.refunds.push({ campaignId: a.campaignId as bigint, amount: a.amount as bigint, txHash: tx, timestamp: ts });
        break;
    }
  }
  state.syncedTo = head;
  lastSync = Date.now();
  return state;
}
