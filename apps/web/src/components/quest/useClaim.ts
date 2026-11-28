"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { uploraEscrowAbi } from "@uplora/shared";
import { ESCROW_ADDRESS, publicClient } from "@/lib/chain";
import { api, ApiError } from "@/lib/queries";
import { txErrorMessage } from "@/lib/txError";
import { useWallet } from "@/lib/wallet";
import { useToast } from "../Toaster";

type Signed = { campaignId: string; user: `0x${string}`; stage: 0 | 1; amount: string; deadline: string; signature: `0x${string}` };

export type ClaimResult = { stage: 0 | 1; amount: number; txHash: string };

/**
 * Claim flow: ask the verifier for a signature, simulate the call so errors show before the wallet opens,
 * send it, wait for the receipt, then refresh everything that depends on it.
 */
export function useClaim(campaignId: string) {
  const w = useWallet();
  const toast = useToast();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<null | "signing" | "wallet" | "confirming">(null);

  const claim = useCallback(
    async (stage: 0 | 1): Promise<ClaimResult | null> => {
      if (!w.address || !ESCROW_ADDRESS) return null;
      try {
        if (!w.onQie && !(await w.switchToQie())) return null;
        setBusy("signing");
        const s = await api<Signed>(`/api/quests/${campaignId}/claim`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ user: w.address, stage }),
        });
        const args = [BigInt(s.campaignId), s.user, s.stage, BigInt(s.amount), BigInt(s.deadline), s.signature] as const;
        await publicClient.simulateContract({ address: ESCROW_ADDRESS, abi: uploraEscrowAbi, functionName: "claim", args, account: w.address });

        setBusy("wallet");
        const wc = w.walletClient();
        if (!wc) throw new Error("Wallet unavailable");
        const hash = await wc.writeContract({ address: ESCROW_ADDRESS, abi: uploraEscrowAbi, functionName: "claim", args, account: w.address, chain: wc.chain });

        setBusy("confirming");
        const t = toast.push({ tone: "pending", title: "Claim submitted", body: "Waiting for QIE to confirm…", tx: hash });
        const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 90_000 });
        if (receipt.status !== "success") {
          toast.update(t, { tone: "error", title: "Claim failed on-chain", body: "No reward was paid. Try again." });
          return null;
        }
        const amount = Number(s.amount) / 1e6;
        toast.update(t, { tone: "success", title: `Claimed ${amount.toFixed(2)} QUSDC`, body: undefined });
        await Promise.all([
          qc.invalidateQueries({ queryKey: ["quest", campaignId] }),
          qc.invalidateQueries({ queryKey: ["campaign", campaignId] }),
          qc.invalidateQueries({ queryKey: ["user"] }),
          qc.invalidateQueries({ queryKey: ["campaigns"] }),
          qc.invalidateQueries({ queryKey: ["leaderboard"] }),
          qc.invalidateQueries({ queryKey: ["returns"] }),
          qc.invalidateQueries({ queryKey: ["stats"] }),
        ]);
        return { stage, amount, txHash: hash };
      } catch (e) {
        toast.push({ tone: "error", title: "Couldn't claim", body: e instanceof ApiError ? e.message : txErrorMessage(e) });
        return null;
      } finally {
        setBusy(null);
      }
    },
    [w, campaignId, toast, qc],
  );

  return { claim, busy };
}
