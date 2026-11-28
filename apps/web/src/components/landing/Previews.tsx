import { BadgeCheck, Check, Clock, Repeat2 } from "lucide-react";
import {
  EXAMPLE_QUEST as Q,
  exampleCompletionReward,
  exampleRetentionReward,
  fmtExampleAmount as amt,
  fmtExampleUsd as usd,
} from "@/lib/exampleQuest";

/** Product preview for the hero. Static illustration of the real UI, labelled as a preview. */
export function HeroPreview() {
  return (
    <div className="relative">
      <PreviewLabel text="Example" />
      <div className="grid gap-4 rounded-[20px] border border-line bg-sunken/70 p-3 sm:grid-cols-2 sm:p-4">
        {/* quest card */}
        <div className="card flex flex-col p-5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[13px] font-medium text-ink-2">
              <span className="grid size-6 place-items-center rounded-md bg-lavender text-[11px] font-semibold text-lavender-ink">Q</span>
              {Q.partner} <BadgeCheck className="size-4 text-brand" />
            </span>
            <span className="rounded-md bg-sunken px-2 py-1 text-[12px] font-medium text-ink-2">Example</span>
          </div>
          <p className="mt-4 text-[16px] font-semibold tracking-[-0.01em]">{Q.title}</p>
          <p className="mt-1 text-sm text-muted">Swap at least {usd(Q.minSwapUsd)} on {Q.partner}</p>
          <p className="mt-5 text-[12px] text-muted">Total reward</p>
          <p className="font-mono text-[22px] leading-none font-medium tnum">
            {amt(Q.totalReward)} <span className="text-[13px] text-muted">{Q.token}</span>
          </p>
          <div className="mt-3 flex h-1.5 gap-[2px] overflow-hidden rounded-full bg-sunken">
            <div className="bar-fill bg-brand" style={{ width: `${Q.completionPct}%` }} />
            <div className="bar-fill bg-lavender-2 [transition-delay:350ms]" style={{ width: `${100 - Q.completionPct}%` }} />
          </div>
          <div className="mt-2 flex items-center justify-between text-[12px] tnum">
            <span className="font-medium text-ink-2">
              {amt(exampleCompletionReward)} of {amt(Q.totalReward)} {Q.token} claimed
            </span>
            <span className="text-muted">{amt(exampleRetentionReward)} on return</span>
          </div>
          <div className="mt-auto flex gap-4 border-t border-line pt-4 text-[12px] text-muted max-sm:mt-5">
            <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{Q.daysLeft}d left</span>
            <span className="inline-flex items-center gap-1"><Repeat2 className="size-3.5" />Return after {Q.returnAfterHours}h</span>
          </div>
        </div>
        {/* progress */}
        <div className="card p-5">
          <p className="text-sm font-semibold">Your progress</p>
          <ol className="mt-4 space-y-3.5">
            {[
              { t: "Action detected", d: `Swap of ${usd(Q.detectedSwapUsd)} found`, s: "done" },
              { t: "Verified on-chain", d: "Priced with QIE Oracle", s: "done" },
              { t: `Claim ${amt(exampleCompletionReward)} ${Q.token}`, d: "Paid from escrow", s: "done" },
              { t: "Retention window", d: `Opens in ${Q.retentionOpensInHours}h`, s: "active" },
              { t: `Claim ${amt(exampleRetentionReward)} ${Q.token}`, d: "", s: "up" },
            ].map((x) => (
              <li key={x.t} className="flex gap-3">
                {x.s === "done" ? (
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand text-white"><Check className="size-3.5" strokeWidth={2.5} /></span>
                ) : x.s === "active" ? (
                  <span className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-brand"><span className="size-2 rounded-full bg-brand" /></span>
                ) : (
                  <span className="size-6 shrink-0 rounded-full border border-line-strong" />
                )}
                <span>
                  <span className={`block text-[13px] font-medium ${x.s === "up" ? "text-muted" : ""}`}>{x.t}</span>
                  {x.d && <span className="block text-[12px] text-muted">{x.d}</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

export function PreviewLabel({ text = "Preview" }: { text?: string }) {
  return (
    <span className="absolute -top-3 left-4 z-10 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] font-medium tracking-wide text-muted uppercase shadow-[var(--shadow-card)]">
      {text}
    </span>
  );
}
