"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ExternalLink, Loader2, Lock } from "lucide-react";
import type { QuestStatus } from "@uplora/worker";
import { explorerTx, fmtDate, fmtDuration } from "@/lib/format";
import { useCountdown } from "./useCountdown";

type StepState = "done" | "active" | "pending" | "upcoming" | "blocked";

type Step = { key: string; title: string; detail?: React.ReactNode; state: StepState };

/** Which of the seven steps is current for each verifier state. */
const CURRENT: Record<QuestStatus["state"], number> = {
  not_eligible: 0,
  eligible: 1,
  verification_pending: 2,
  completion_claimable: 3,
  retention_period: 4,
  retention_waiting: 5,
  retention_claimable: 6,
  completed: 7,
  closed: -1,
};

export function QuestProgress({ status, completionAmt, retentionAmt }: { status: QuestStatus; completionAmt: string; retentionAmt: string }) {
  const s = status;
  let current = CURRENT[s.state];
  // a pending verification after the first claim belongs to the return step
  if (s.state === "verification_pending" && s.completionClaimed) current = 5;
  if (s.state === "closed") current = s.completionClaimed ? 5 : s.completionAction ? 3 : 1;
  const remaining = useCountdown(s.state === "retention_period" ? s.retentionOpensAt : null);

  const stateFor = (i: number): StepState => {
    if (i < current) return "done";
    if (i === current) {
      if (s.state === "not_eligible" || s.state === "closed") return "blocked";
      if (s.state === "verification_pending") return "pending";
      return "active";
    }
    return "upcoming";
  };

  const txLink = (hash: string, label: string) => (
    <a href={explorerTx(hash)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
      {label} <ExternalLink className="size-3" />
    </a>
  );

  const steps: Step[] = [
    {
      key: "eligible",
      title: "Eligible",
      detail:
        s.state === "not_eligible" ? (
          <span className="text-danger">{s.eligibility.reasons[0]}</span>
        ) : (
          "Your wallet meets this campaign's rules."
        ),
      state: stateFor(0),
    },
    {
      key: "action",
      title: "Action detected",
      detail: s.completionAction ? (
        <>Found on {fmtDate(s.completionAction.timestamp)} · {txLink(s.completionAction.txHash, "View tx")}</>
      ) : (
        "Complete the action on the partner dApp. We watch the chain for it."
      ),
      state: stateFor(1),
    },
    {
      key: "verify",
      title: "Verified on-chain",
      detail:
        s.state === "verification_pending" && !s.completionClaimed
          ? "Waiting for block confirmations. This takes a few seconds."
          : s.completionAction?.usd != null
            ? `Value checked with QIE Oracle: $${s.completionAction.usd.toFixed(2)}`
            : "Matched against the campaign's on-chain rules.",
      state: stateFor(2),
    },
    {
      key: "claim1",
      title: `Claim ${completionAmt} QUSDC`,
      detail: s.completionClaimed ? "Completion reward claimed." : "Paid now from the campaign escrow.",
      state: stateFor(3),
    },
    {
      key: "window",
      title: "Retention window",
      detail:
        s.state === "retention_period" ? (
          <span className="font-medium text-ink-2">
            Opens in <span className="font-mono tnum">{fmtDuration(remaining)}</span>
            {s.retentionOpensAt && <span className="font-normal text-muted"> · {fmtDate(s.retentionOpensAt)}</span>}
          </span>
        ) : s.retentionOpensAt ? (
          `Opened ${fmtDate(s.retentionOpensAt)}`
        ) : (
          "Starts after your first verified action."
        ),
      state: stateFor(4),
    },
    {
      key: "return",
      title: "Return verified",
      detail: s.retentionAction ? (
        <>Repeat action on {fmtDate(s.retentionAction.timestamp)} · {txLink(s.retentionAction.txHash, "View tx")}</>
      ) : s.state === "retention_waiting" ? (
        "The window is open. Repeat the action to unlock the rest."
      ) : (
        `Repeat the action before ${fmtDate(s.retentionClosesAt)}.`
      ),
      state: stateFor(5),
    },
    {
      key: "claim2",
      title: `Claim ${retentionAmt} QUSDC`,
      detail: s.retentionClaimed ? "All rewards claimed. Nice work." : "Your retention reward, held in escrow for you.",
      state: stateFor(6),
    },
  ];

  return (
    <ol className="relative" aria-label="Quest progress">
      {steps.map((st, i) => (
        <li key={st.key} className="relative flex gap-3.5 pb-6 last:pb-0" aria-current={st.state === "active" || st.state === "pending" ? "step" : undefined}>
          {i < steps.length - 1 && (
            <span className="absolute top-8 left-[13px] h-[calc(100%-1.75rem)] w-0.5 overflow-hidden rounded bg-line" aria-hidden>
              <motion.span
                className="block w-full bg-brand"
                initial={false}
                animate={{ height: st.state === "done" ? "100%" : "0%" }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1], delay: i * 0.05 }}
              />
            </span>
          )}
          <StepDot state={st.state} index={i} />
          <div className="min-w-0 pt-1">
            <p className={`text-sm font-medium ${st.state === "upcoming" ? "text-faint" : "text-ink"}`}>{st.title}</p>
            {st.detail && st.state !== "upcoming" && <div className="mt-0.5 text-[13px] text-muted">{st.detail}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function StepDot({ state, index }: { state: StepState; index: number }) {
  return (
    <span className="relative z-10 grid size-7 shrink-0 place-items-center" aria-hidden>
      <AnimatePresence mode="wait" initial={false}>
        {state === "done" && (
          <motion.span
            key="done"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="grid size-7 place-items-center rounded-full bg-brand text-white"
          >
            <Check className="size-4" strokeWidth={2.5} />
          </motion.span>
        )}
        {state === "active" && (
          <motion.span key="active" initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="relative grid size-7 place-items-center rounded-full border-2 border-brand bg-surface">
            <span className="size-2 rounded-full bg-brand" />
            <span className="absolute inset-0 animate-ping rounded-full border-2 border-brand/30 [animation-duration:2s]" />
          </motion.span>
        )}
        {state === "pending" && (
          <motion.span key="pending" initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="grid size-7 place-items-center rounded-full border-2 border-pending bg-pending-tint text-pending">
            <Loader2 className="size-3.5 animate-spin" />
          </motion.span>
        )}
        {state === "blocked" && (
          <motion.span key="blocked" className="grid size-7 place-items-center rounded-full border-2 border-danger/40 bg-danger-tint text-danger">
            <Lock className="size-3.5" />
          </motion.span>
        )}
        {state === "upcoming" && (
          <motion.span key="up" className="grid size-7 place-items-center rounded-full border border-line-strong bg-surface font-mono text-[11px] text-faint">
            {index + 1}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
