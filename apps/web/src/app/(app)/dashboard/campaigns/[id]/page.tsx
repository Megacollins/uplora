"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, Pause, Play, Square, Undo2, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { parseUnits } from "viem";
import { ADDRESSES, CLAIM_GRACE_SECONDS, erc20Abi, uploraEscrowAbi } from "@uplora/shared";
import { ActivityChart } from "@/components/dashboard/ActivityChart";
import { FundsBreakdown } from "@/components/dashboard/FundsBreakdown";
import { Metric } from "@/components/dashboard/Metric";
import { ErrorState } from "@/components/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { campaignView, STATUS_LABEL } from "@/lib/campaign";
import { ESCROW_ADDRESS, publicClient } from "@/lib/chain";
import { explorerAddress, explorerTx, fmtDate, fmtDuration, fmtPct, fmtToken, shortAddr } from "@/lib/format";
import { useCampaign, useReturns } from "@/lib/queries";
import { ReturnArcs } from "@/components/returns/ReturnArcs";
import { useTx } from "@/lib/useTx";
import { useWallet } from "@/lib/wallet";

export default function CampaignAdminPage() {
  const { id } = useParams<{ id: string }>();
  const q = useCampaign(id);
  const rq = useReturns(id);
  const w = useWallet();
  const { send, pending } = useTx();
  const [topUp, setTopUp] = useState("");

  const participants = useMemo(() => {
    const rows = new Map<string, { user: string; completedAt?: number; returnedAt?: number; paid: bigint; tx: string }>();
    for (const c of q.data?.claims ?? []) {
      const r = rows.get(c.user) ?? { user: c.user, paid: 0n, tx: c.txHash };
      if (c.stage === 0) r.completedAt = c.timestamp;
      else r.returnedAt = c.timestamp;
      r.paid += BigInt(c.amount);
      rows.set(c.user, r);
    }
    return [...rows.values()].sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  }, [q.data]);

  if (q.isLoading)
    return (
      <div className="space-y-4">
        <div className="skeleton h-10 w-1/2" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton h-28" />)}</div>
        <div className="skeleton h-64" />
      </div>
    );
  if (q.isError) return <ErrorState message={q.error.message} onRetry={() => q.refetch()} />;
  const c = q.data!.campaign;
  if (!c.metadata) return <ErrorState message="This campaign's details couldn't be read." />;
  const v = campaignView(c);
  const s = c.stats;
  const st = STATUS_LABEL[v.status];
  const isOwner = w.address === c.owner;
  const now = Math.floor(Date.now() / 1000);
  const refundOpensAt = c.endTime + CLAIM_GRACE_SECONDS;
  const canRefund = now >= refundOpensAt && BigInt(s.available) + (now >= c.endTime + c.retentionWindow + CLAIM_GRACE_SECONDS ? BigInt(s.reserved) : 0n) > 0n;
  const running = now < c.endTime;
  const money = (raw: string | null) => (raw === null ? null : Number(raw) / 1e6);

  const call = (functionName: string, args: readonly unknown[], labels: { pending: string; success: string }) =>
    send({ address: ESCROW_ADDRESS!, abi: uploraEscrowAbi, functionName, args }, labels, functionName);

  const doTopUp = async () => {
    const amt = parseUnits(topUp || "0", 6);
    if (amt <= 0n) return;
    const allowance = await publicClient.readContract({ address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "allowance", args: [w.address!, ESCROW_ADDRESS!] });
    if (allowance < amt) {
      const ok = await send({ address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "approve", args: [ESCROW_ADDRESS!, amt] }, { pending: "Approving QUSDC", success: "QUSDC approved" }, "approve");
      if (!ok) return;
    }
    const r = await call("topUp", [BigInt(c.id), amt], { pending: "Adding budget", success: `Added ${topUp} QUSDC` });
    if (r) setTopUp("");
  };

  return (
    <div>
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Dashboard
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Badge tone={st.tone}>{st.label}</Badge>
            <span className="text-[13px] text-muted">#{c.id} · {v.timeLeft}</span>
          </div>
          <h1 className="mt-2 font-display text-[36px] leading-[1.05] tracking-[-0.01em] md:text-[44px]">{v.title}</h1>
          <p className="mt-1 text-sm text-muted">{v.action} · {v.reward} QUSDC per user ({v.completionPct}/{100 - v.completionPct}) · return after {fmtDuration(c.retentionWindow)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/campaigns/${c.id}/export`} className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[13px] font-medium hover:bg-sunken/50">
            <Download className="size-4" /> Export CSV
          </a>
          <Link href={`/quests/${c.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[13px] font-medium hover:bg-sunken/50">
            View as user <ExternalLink className="size-3.5" />
          </Link>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Cost per retained user" value={money(s.costPerRetainedUser)} format={(n) => `$${n.toFixed(2)}`} emphasis empty="No returns yet" hint="Spend ÷ users who claimed retention" />
        <Metric label="Campaign spend" value={money(s.expenditure)} format={(n) => `$${n.toFixed(2)}`} hint="Rewards paid + platform fee" />
        <Metric label="Remaining budget" value={money(s.available)} format={(n) => `${n.toFixed(2)}`} hint={`QUSDC · covers ${v.budgetLeftUsers} more users`} />
        <Metric label="Participants" value={s.completions} hint={c.maxParticipants ? `of ${c.maxParticipants} max` : "Wallets with a verified completion"} />
        <Metric label="Verified completions" value={s.completions} />
        <Metric label="Retained users" value={s.retained} />
        <Metric label="Retention rate" value={s.retentionRate === null ? null : s.retentionRate * 100} format={(n) => `${n.toFixed(0)}%`} empty="—" hint="Returned ÷ completed" />
        <Metric label="Completion rate" value={s.slotsFilled === null ? null : s.slotsFilled * 100} format={(n) => `${n.toFixed(0)}%`} empty="No cap set" hint="Completions ÷ participant cap" />
      </div>

      <div className="card mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold">Who came back</h3>
          <p className="text-[12px] text-muted">
            <span className="font-mono text-ink tnum">{s.retained}</span> of <span className="font-mono text-ink tnum">{s.completions}</span> returned
          </p>
        </div>
        <div className="mt-5">
          <ReturnArcs participants={rq.data?.participants} loading={rq.isLoading} size="sm" />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="card p-5">
          <ActivityChart claims={q.data!.claims} from={c.startTime} to={Math.min(c.endTime + c.retentionWindow, now)} />
        </div>
        <div className="card p-5">
          <h3 className="text-sm font-semibold">Funding & escrow</h3>
          <div className="mt-4"><FundsBreakdown s={s} /></div>
        </div>
      </div>

      {/* management */}
      <div className="card mt-6 p-5">
        <h3 className="text-sm font-semibold">Manage</h3>
        {!isOwner ? (
          <p className="mt-2 flex items-center gap-2 text-sm text-muted">
            <Wallet className="size-4" /> Only the owner ({shortAddr(c.owner)}) can manage this campaign.
            {!w.address && <button className="font-medium text-brand hover:underline" onClick={w.connect}>Connect wallet</button>}
          </p>
        ) : (
          <div className="mt-4 grid gap-6 lg:grid-cols-3">
            <div>
              <p className="text-[13px] font-medium text-ink-2">Top up budget</p>
              <div className="mt-2 flex gap-2">
                <Input inputMode="decimal" placeholder="Amount" value={topUp} onChange={(e) => setTopUp(e.target.value)} suffix="QUSDC" disabled={!running} />
                <Button onClick={doTopUp} loading={pending === "topUp" || pending === "approve"} disabled={!running || !(Number(topUp) > 0)}>Add</Button>
              </div>
              <p className="mt-1.5 text-[12px] text-muted">{running ? "The platform fee applies to top-ups." : "Ended campaigns can't be topped up."}</p>
            </div>
            <div>
              <p className="text-[13px] font-medium text-ink-2">Status</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {c.paused ? (
                  <Button variant="secondary" onClick={() => call("setPaused", [BigInt(c.id), false], { pending: "Resuming", success: "Campaign resumed" })} loading={pending === "setPaused"}>
                    <Play className="size-4" /> Resume
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={() => call("setPaused", [BigInt(c.id), true], { pending: "Pausing", success: "Campaign paused" })} loading={pending === "setPaused"} disabled={!running}>
                    <Pause className="size-4" /> Pause
                  </Button>
                )}
                <Button
                  variant="danger"
                  disabled={!running}
                  loading={pending === "endCampaign"}
                  onClick={() => {
                    if (confirm("End this campaign now? New completions stop. Users who already completed can still claim their retention reward.")) call("endCampaign", [BigInt(c.id)], { pending: "Ending campaign", success: "Campaign ended" });
                  }}
                >
                  <Square className="size-4" /> End now
                </Button>
              </div>
              <p className="mt-1.5 text-[12px] text-muted">Pausing stops new completions only. Returning users are always paid.</p>
            </div>
            <div>
              <p className="text-[13px] font-medium text-ink-2">Refund unused budget</p>
              <Button className="mt-2" variant="secondary" disabled={!canRefund} loading={pending === "refund"} onClick={() => call("refund", [BigInt(c.id)], { pending: "Refunding", success: "Unused budget refunded" })}>
                <Undo2 className="size-4" /> Refund {fmtToken(s.available)} QUSDC
              </Button>
              <p className="mt-1.5 text-[12px] text-muted">
                {now < refundOpensAt ? `Opens ${fmtDate(refundOpensAt)} (24h after the end, for pending claims).` : "Reserves for returning users are released after their claim window closes."}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* participants (also the chart's table view) */}
      <div className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="text-sm font-semibold">Participant activity</h3>
          <span className="text-[12px] text-muted tnum">{participants.length} {participants.length === 1 ? "wallet" : "wallets"}</span>
        </div>
        {participants.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">No verified participants yet. Share the quest link to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-[12px] text-muted">
                  <th className="px-5 py-3 font-medium">Wallet</th>
                  <th className="px-3 py-3 font-medium">Completed</th>
                  <th className="px-3 py-3 font-medium">Returned</th>
                  <th className="px-5 py-3 text-right font-medium">Paid</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((p) => (
                  <tr key={p.user} className="border-t border-line">
                    <td className="px-5 py-3"><a href={explorerAddress(p.user)} target="_blank" rel="noopener noreferrer" className="font-mono text-[13px] hover:text-brand">{shortAddr(p.user)}</a></td>
                    <td className="px-3 py-3 text-ink-2">{p.completedAt ? fmtDate(p.completedAt) : "—"}</td>
                    <td className="px-3 py-3">{p.returnedAt ? <span className="text-success">{fmtDate(p.returnedAt)}</span> : <span className="text-muted">Not yet</span>}</td>
                    <td className="px-5 py-3 text-right font-mono tnum">{fmtToken(p.paid)} QUSDC</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-6 text-[12px] text-muted">
        Every number on this page comes from UploraEscrow events on QIE Mainnet.{" "}
        <a href={explorerTx(c.createdTx)} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">Creation transaction</a> ·{" "}
        {ESCROW_ADDRESS && <a href={explorerAddress(ESCROW_ADDRESS)} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">Escrow contract</a>}
        {" "}· Completion rate uses the participant cap because visits without an on-chain action aren&apos;t tracked.
      </p>
    </div>
  );
}
