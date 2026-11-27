"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, BadgeCheck, Gift, Info, ShieldAlert, ShieldCheck, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ErrorState } from "@/components/ErrorState";
import { QuestProgress } from "@/components/quest/QuestProgress";
import { RewardCelebration } from "@/components/quest/RewardCelebration";
import { useClaim, type ClaimResult } from "@/components/quest/useClaim";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { campaignView, STATUS_LABEL } from "@/lib/campaign";
import { fmtDate, fmtToken } from "@/lib/format";
import { useCampaign, useQuestStatus } from "@/lib/queries";
import { useWallet } from "@/lib/wallet";

export default function QuestPage() {
  const { id } = useParams<{ id: string }>();
  const cq = useCampaign(id);
  const w = useWallet();
  const sq = useQuestStatus(id, w.address);
  const { claim, busy } = useClaim(id);
  const [celebrate, setCelebrate] = useState<ClaimResult | null>(null);

  // "reward unlocked" moment when the retention reward becomes claimable while the page is open
  const prev = useRef<string | undefined>(undefined);
  const [unlocked, setUnlocked] = useState(false);
  useEffect(() => {
    const s = sq.data?.state;
    if (s === "retention_claimable" && prev.current && prev.current !== s) setUnlocked(true);
    prev.current = s;
  }, [sq.data?.state]);

  if (cq.isLoading) return <DetailSkeleton />;
  if (cq.isError) return <ErrorState message={cq.error.message} onRetry={() => cq.refetch()} />;
  const c = cq.data!.campaign;
  if (!c.metadata) return <ErrorState message="This campaign's details couldn't be read." />;
  const v = campaignView(c);
  const st = STATUS_LABEL[v.status];
  const s = sq.data;

  const onClaim = async (stage: 0 | 1) => {
    const r = await claim(stage);
    if (r) {
      setUnlocked(false);
      setCelebrate(r);
    }
  };

  const busyLabel = busy === "signing" ? "Verifying…" : busy === "wallet" ? "Confirm in wallet…" : busy === "confirming" ? "Confirming…" : null;

  return (
    <div>
      <Link href="/quests" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> All quests
      </Link>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_380px] lg:gap-8">
        {/* left: what & why */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={st.tone}>{st.label}</Badge>
            <Badge tone="outline" className="capitalize">{v.category}</Badge>
            <span className="text-[13px] text-muted">{v.timeLeft}</span>
          </div>
          <h1 className="mt-3 font-display text-[36px] leading-[1.05] tracking-[-0.01em] md:text-[44px]">{v.title}</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-2">{v.description}</p>

          <div className="card mt-6 p-5">
            <h2 className="text-[13px] font-semibold tracking-wide text-faint uppercase">What to do</h2>
            <p className="mt-2 text-[15px] font-medium">{v.action}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a href={v.partnerUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] bg-ink px-4 text-sm font-medium text-white hover:bg-ink-2">
                Open {v.partnerName} <ArrowUpRight className="size-4" />
              </a>
              {v.partnerVerified ? (
                <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-2">
                  <ShieldCheck className="size-4 text-brand" /> Verified link to <span className="font-mono text-[12px]">{v.partnerHost}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[13px] text-pending">
                  <ShieldAlert className="size-4" /> Unverified link: <span className="font-mono text-[12px]">{v.partnerHost}</span>. Check the address before signing anything.
                </span>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="card p-5">
              <h2 className="text-[13px] font-semibold tracking-wide text-faint uppercase">Reward</h2>
              <p className="mt-2 font-mono text-3xl font-medium tnum">
                {v.reward} <span className="text-base text-muted">QUSDC</span>
              </p>
              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-brand" />On completion ({v.completionPct}%)</span>
                  <span className="font-mono tnum">{v.completion}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-lavender-2" />When you return ({100 - v.completionPct}%)</span>
                  <span className="font-mono tnum">{v.retention}</span>
                </div>
              </div>
              <p className="mt-4 text-[13px] text-muted">The return reward unlocks when you repeat the action at least {v.retentionWindow} after your first one.</p>
            </div>
            <div className="card p-5">
              <h2 className="text-[13px] font-semibold tracking-wide text-faint uppercase">Eligibility</h2>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li className="flex items-start gap-2">
                  <BadgeCheck className={`mt-0.5 size-4 ${v.requiresQieId ? "text-brand" : "text-faint"}`} />
                  {v.requiresQieId ? "Wallet holds a QIE ID (.qie name)" : "No QIE ID required"}
                </li>
                {v.minTxCount > 0 && (
                  <li className="flex items-start gap-2">
                    <Info className="mt-0.5 size-4 text-faint" />
                    At least {v.minTxCount} past transactions from this wallet
                  </li>
                )}
                <li className="flex items-start gap-2">
                  <Info className="mt-0.5 size-4 text-faint" />
                  {v.slotsLeft !== null ? <span className="tnum">{v.slotsLeft} of {c.maxParticipants} spots left</span> : <span className="tnum">Budget for {v.budgetLeftUsers} more users</span>}
                </li>
                <li className="flex items-start gap-2">
                  <Info className="mt-0.5 size-4 text-faint" />
                  Runs {fmtDate(c.startTime)} – {fmtDate(c.endTime)}
                </li>
              </ul>
            </div>
          </div>

          <p className="mt-6 flex items-start gap-2 text-[13px] text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-faint" />
            Verification reads QIE Mainnet directly. You never submit screenshots or forms. Rewards sit in escrow at{" "}
            {fmtToken(c.stats.available)} QUSDC available plus {fmtToken(c.stats.reserved)} reserved for returning users.
          </p>
        </div>

        {/* right: your progress */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <h2 className="text-[15px] font-semibold">Your progress</h2>
            <AnimatePresence>
              {unlocked && (
                <motion.div
                  initial={{ opacity: 0, height: 0, scale: 0.96 }}
                  animate={{ opacity: 1, height: "auto", scale: 1 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 overflow-hidden"
                >
                  <div className="flex items-center gap-2.5 rounded-lg border border-success/20 bg-success-tint px-3 py-2.5 text-[13px] font-medium text-success">
                    <motion.span initial={{ rotate: -20, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 14 }}>
                      <Gift className="size-4" />
                    </motion.span>
                    Reward unlocked: {v.retention} QUSDC is ready to claim.
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-5">
              {!w.address ? (
                <div className="text-center">
                  <p className="text-sm text-muted">Connect your wallet to check eligibility and track this quest.</p>
                  <Button className="mt-4 w-full" onClick={w.connect} loading={w.connecting}>
                    <Wallet className="size-4" /> Connect wallet
                  </Button>
                </div>
              ) : sq.isLoading ? (
                <div className="space-y-5" aria-label="Checking the chain">
                  {Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className="flex gap-3">
                      <div className="skeleton size-7 rounded-full" />
                      <div className="flex-1 space-y-1.5"><div className="skeleton h-4 w-1/2" /><div className="skeleton h-3 w-3/4" /></div>
                    </div>
                  ))}
                  <p className="text-[12px] text-muted">Scanning QIE Mainnet for your activity…</p>
                </div>
              ) : sq.isError ? (
                <ErrorState message={sq.error.message} onRetry={() => sq.refetch()} />
              ) : s ? (
                <>
                  <QuestProgress status={s} completionAmt={v.completion} retentionAmt={v.retention} />
                  <p className="mt-5 rounded-lg bg-sunken px-3 py-2.5 text-[13px] text-ink-2">{s.message}</p>
                  {(s.state === "completion_claimable" || s.state === "retention_claimable") && (
                    <Button
                      size="lg"
                      className="mt-4 w-full"
                      loading={!!busy}
                      onClick={() => onClaim(s.state === "completion_claimable" ? 0 : 1)}
                    >
                      {busyLabel ?? `Claim ${s.state === "completion_claimable" ? v.completion : v.retention} QUSDC`}
                    </Button>
                  )}
                  {(s.state === "eligible" || s.state === "retention_waiting") && (
                    <a href={v.partnerUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-line-strong text-sm font-medium hover:bg-sunken/50">
                      {s.state === "eligible" ? "Do it on" : "Return to"} {v.partnerName} <ArrowUpRight className="size-4" />
                    </a>
                  )}
                  <p className="mt-3 text-center text-[12px] text-muted">
                    Last checked {new Date(s.checkedAt * 1000).toLocaleTimeString()} ·{" "}
                    <button className="font-medium text-brand hover:underline" onClick={() => sq.refetch()} disabled={sq.isFetching}>
                      {sq.isFetching ? "Checking…" : "Check now"}
                    </button>
                  </p>
                </>
              ) : null}
            </div>
          </div>
        </aside>
      </div>

      <RewardCelebration
        open={!!celebrate}
        amount={celebrate?.amount ?? 0}
        stage={celebrate?.stage ?? 0}
        txHash={celebrate?.txHash}
        onClose={() => setCelebrate(null)}
      />
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div>
        <div className="skeleton h-4 w-24" />
        <div className="skeleton mt-6 h-10 w-2/3" />
        <div className="skeleton mt-3 h-4 w-full max-w-lg" />
        <div className="skeleton mt-8 h-36 w-full" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="skeleton h-48" />
          <div className="skeleton h-48" />
        </div>
      </div>
      <div className="skeleton h-96" />
    </div>
  );
}
