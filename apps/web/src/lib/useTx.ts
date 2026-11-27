"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import type { Abi } from "viem";
import { useToast } from "@/components/Toaster";
import { publicClient } from "./chain";
import { txErrorMessage } from "./txError";
import { useWallet } from "./wallet";

type Call = { address: `0x${string}`; abi: Abi; functionName: string; args?: readonly unknown[] };

/**
 * Send one contract call with consistent UX: network check, simulation (so reverts surface
 * before the wallet opens), pending toast with explorer link, receipt wait, query refresh.
 */
export function useTx() {
  const w = useWallet();
  const toast = useToast();
  const qc = useQueryClient();
  const [pending, setPending] = useState<string | null>(null);

  const send = useCallback(
    async (call: Call, labels: { pending: string; success: string }, key = call.functionName) => {
      if (!w.address) {
        await w.connect();
        return null;
      }
      setPending(key);
      try {
        if (!w.onQie && !(await w.switchToQie())) return null;
        await publicClient.simulateContract({ ...call, account: w.address } as never);
        const wc = w.walletClient();
        if (!wc) throw new Error("Wallet unavailable");
        const hash = await wc.writeContract({ ...call, account: w.address, chain: wc.chain } as never);
        const t = toast.push({ tone: "pending", title: labels.pending, body: "Waiting for QIE to confirm…", tx: hash });
        const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 90_000 });
        if (receipt.status !== "success") {
          toast.update(t, { tone: "error", title: "Transaction failed on-chain", body: "Nothing changed. Try again." });
          return null;
        }
        toast.update(t, { tone: "success", title: labels.success, body: undefined });
        await qc.invalidateQueries();
        return receipt;
      } catch (e) {
        toast.push({ tone: "error", title: "Transaction not sent", body: txErrorMessage(e) });
        return null;
      } finally {
        setPending(null);
      }
    },
    [w, toast, qc],
  );

  return { send, pending };
}
