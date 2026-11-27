import { getAddress, type PublicClient } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import {
  ADDRESSES,
  CLAIM_GRACE_SECONDS,
  CLAIM_TYPES,
  QIE_MAINNET,
  Stage,
  claimDomain,
  erc721BalanceAbi,
  uploraEscrowAbi,
  type Address,
} from "@uplora/shared";
import { CONFIRMATIONS } from "./client";
import { findQualifyingActions, type MatchedAction } from "./actions";
import { escrowAddress, getIndex, type IndexedCampaign } from "./escrowIndex";
import { blockAtOrAfter, blockTimestamp } from "./logs";

export type QuestState =
  | "not_eligible"
  | "eligible"
  | "verification_pending"
  | "completion_claimable"
  | "retention_period"
  | "retention_waiting"
  | "retention_claimable"
  | "completed"
  | "closed";

export type QuestStatus = {
  campaignId: string;
  user: Address;
  state: QuestState;
  /** Human sentence explaining what to do next. */
  message: string;
  eligibility: { qieId: boolean | null; txCount: number; reasons: string[] };
  completionAction: MatchedAction | null;
  retentionAction: MatchedAction | null;
  completionClaimed: boolean;
  retentionClaimed: boolean;
  /** Unix seconds when a repeat action starts counting for retention. */
  retentionOpensAt: number | null;
  /** Unix seconds after which retention can no longer be claimed. */
  retentionClosesAt: number;
  amounts: { completion: string; retention: string };
  checkedAt: number;
};

function amounts(c: IndexedCampaign) {
  const completion = (c.rewardPerUser * BigInt(c.completionBps)) / 10_000n;
  return { completion, retention: c.rewardPerUser - completion };
}

const cache = new Map<string, { at: number; status: QuestStatus }>();

export async function getQuestStatus(client: PublicClient, campaignId: bigint, userIn: Address, maxAgeMs = 10_000): Promise<QuestStatus> {
  const user = getAddress(userIn);
  const key = `${campaignId}:${user}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < maxAgeMs) return hit.status;

  const index = await getIndex(client);
  const escrow = escrowAddress();
  if (!index || !escrow) throw new VerifyError("NOT_DEPLOYED", "Uplora contracts are not deployed yet.");
  const c = index.campaigns.get(campaignId.toString());
  if (!c || !c.metadata) throw new VerifyError("UNKNOWN_CAMPAIGN", "This campaign does not exist.");

  const { completion, retention } = amounts(c);
  const retentionClosesAt = c.endTime + c.retentionWindow + CLAIM_GRACE_SECONDS;

  const [qieIdBal, txCount, completionClaimed, retentionClaimed, latest] = await Promise.all([
    client
      .readContract({ address: ADDRESSES.QIE_ID_REGISTRY, abi: erc721BalanceAbi, functionName: "balanceOf", args: [user] })
      .catch(() => null),
    client.getTransactionCount({ address: user }),
    client.readContract({ address: escrow, abi: uploraEscrowAbi, functionName: "claimed", args: [campaignId, user, Stage.COMPLETION] }),
    client.readContract({ address: escrow, abi: uploraEscrowAbi, functionName: "claimed", args: [campaignId, user, Stage.RETENTION] }),
    client.getBlockNumber({ cacheTime: 0 }),
  ]);
  // chain time, not server time: the contract and the actions are judged by block timestamps
  const now = await blockTimestamp(client, latest);

  const reasons: string[] = [];
  const qieId = qieIdBal === null ? null : qieIdBal > 0n;
  if (c.metadata.eligibility.requireQieId && qieId === false) reasons.push("Needs a QIE ID (.qie name) in this wallet.");
  if (c.metadata.eligibility.requireQieId && qieId === null) reasons.push("Could not check QIE ID right now. Try again shortly.");
  if (txCount < c.metadata.eligibility.minTxCount)
    reasons.push(`Wallet needs at least ${c.metadata.eligibility.minTxCount} past transactions (has ${txCount}).`);

  // scan from campaign start to the chain head
  const startBlock = c.startTime <= c.createdAt ? c.createdBlock : await blockAtOrAfter(client, c.startTime, latest);
  const actions = await findQualifyingActions(client, c.metadata.action, user, startBlock, latest);
  const confirmedHead = latest - CONFIRMATIONS;
  const confirmed = actions.filter((a) => a.blockNumber <= confirmedHead);

  const completionAction = confirmed.find((a) => a.timestamp >= c.startTime && a.timestamp <= c.endTime) ?? null;
  const retentionOpensAt = completionAction ? completionAction.timestamp + c.retentionWindow : null;
  const retentionAction =
    completionAction && retentionOpensAt !== null
      ? (confirmed.find((a) => a.timestamp >= retentionOpensAt && a.timestamp < retentionClosesAt && a.txHash !== completionAction.txHash) ?? null)
      : null;

  let state: QuestState;
  let message: string;
  if (retentionClaimed) {
    state = "completed";
    message = "You've claimed both rewards for this quest.";
  } else if (completionClaimed) {
    if (now >= retentionClosesAt) {
      state = "closed";
      message = "The retention claim period for this campaign has closed.";
    } else if (retentionOpensAt !== null && now < retentionOpensAt) {
      state = "retention_period";
      message = "Come back after the retention window opens and repeat the action to unlock the rest.";
    } else if (retentionAction) {
      state = "retention_claimable";
      message = "Your return visit is verified. Claim your retention reward.";
    } else if (actions.some((a) => retentionOpensAt !== null && a.timestamp >= retentionOpensAt && a.blockNumber > confirmedHead)) {
      state = "verification_pending";
      message = "We found your repeat action. Waiting for it to confirm (a few seconds).";
    } else {
      state = "retention_waiting";
      message = "The retention window is open. Repeat the action to unlock the rest of your reward.";
    }
  } else if (reasons.length) {
    state = "not_eligible";
    message = reasons[0];
  } else if (completionAction) {
    if (c.paused) {
      state = "closed";
      message = "The campaign owner paused this campaign. Your action is recorded; check back later.";
    } else if (now > c.endTime + CLAIM_GRACE_SECONDS) {
      state = "closed";
      message = "This campaign's claim period has ended.";
    } else {
      state = "completion_claimable";
      message = "Action verified on-chain. Claim your completion reward.";
    }
  } else if (actions.some((a) => a.blockNumber > confirmedHead)) {
    state = "verification_pending";
    message = "Action detected. Waiting for confirmation (a few seconds).";
  } else if (now > c.endTime) {
    state = "closed";
    message = "This campaign has ended.";
  } else if (now < c.startTime) {
    state = "eligible";
    message = "This campaign has not started yet.";
  } else {
    state = "eligible";
    message = "You're eligible. Complete the action on the partner dApp; we'll detect it automatically.";
  }

  const status: QuestStatus = {
    campaignId: campaignId.toString(),
    user,
    state,
    message,
    eligibility: { qieId, txCount, reasons },
    completionAction,
    retentionAction,
    completionClaimed,
    retentionClaimed,
    retentionOpensAt,
    retentionClosesAt,
    amounts: { completion: completion.toString(), retention: retention.toString() },
    checkedAt: now,
  };
  cache.set(key, { at: Date.now(), status });
  return status;
}

export class VerifyError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Seconds a claim signature stays valid. */
export const SIGNATURE_TTL = 30 * 60;

/**
 * Sign a claim only when the on-chain record supports it right now.
 * The contract re-checks budget, pause state, caps and double claims.
 */
export async function signClaim(client: PublicClient, campaignId: bigint, user: Address, stage: Stage) {
  const key = process.env.VERIFIER_PRIVATE_KEY as `0x${string}` | undefined;
  if (!key) throw new VerifyError("NO_SIGNER", "Claims are temporarily unavailable.");
  const status = await getQuestStatus(client, campaignId, user, 0);
  const want = stage === Stage.COMPLETION ? "completion_claimable" : "retention_claimable";
  if (status.state !== want) throw new VerifyError("NOT_CLAIMABLE", status.message);

  const escrow = escrowAddress()!;
  const amount = BigInt(stage === Stage.COMPLETION ? status.amounts.completion : status.amounts.retention);
  const deadline = BigInt(status.checkedAt + SIGNATURE_TTL);
  const account = privateKeyToAccount(key);
  const signature = await account.signTypedData({
    domain: claimDomain(QIE_MAINNET.id, escrow),
    types: CLAIM_TYPES,
    primaryType: "Claim",
    message: { campaignId, user: status.user, stage, amount, deadline },
  });
  return { campaignId: campaignId.toString(), user: status.user, stage, amount: amount.toString(), deadline: deadline.toString(), signature };
}
