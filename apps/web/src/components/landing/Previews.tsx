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
      <PreviewLabel />
      <div className="grid gap-3 rounded-[20px] border border-line bg-sunken/70 p-3 shadow-[var(--shadow-pop)] sm:grid-cols-[1.05fr_1fr] sm:p-4">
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
            <div className="bg-brand" style={{ width: `${Q.completionPct}%` }} />
            <div className="bg-lavender-2" style={{ width: `${100 - Q.completionPct}%` }} />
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

/** Sample dashboard for the analytics section. Clearly labelled; numbers are illustrative. */
export function AnalyticsPreview() {
  const bars = [
    [4, 0], [7, 0], [9, 0], [6, 0], [8, 0], [5, 0], [7, 0], [3, 4], [4, 6], [2, 5], [3, 7], [2, 4],
  ];
  return (
    <div className="relative">
      <PreviewLabel text="Sample data" />
      <div className="card p-5 shadow-[var(--shadow-pop)] sm:p-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Cost per retained user", "$3.42", true],
            ["Completions", "68", false],
            ["Retained", "26", false],
            ["Retention rate", "38%", false],
          ].map(([k, v, e]) => (
            <div key={k as string} className={`rounded-xl border p-3.5 ${e ? "border-brand/30 bg-lavender/50" : "border-line"}`}>
              <p className={`text-[11px] font-medium ${e ? "text-lavender-ink" : "text-muted"}`}>{k}</p>
              <p className="mt-1.5 font-mono text-xl font-medium tnum">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between text-[12px]">
          <span className="font-medium">Verified claims per day</span>
          <span className="flex gap-3 text-ink-2">
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#4a2fbf]" />Completion</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#9b87e8]" />Retention</span>
          </span>
        </div>
        <div className="mt-3 flex h-32 items-end gap-[3px] border-b border-ink/20" aria-hidden>
          {bars.map(([c, r], i) => (
            <div key={i} className="flex flex-1 flex-col justify-end gap-[2px]">
              {r > 0 && <div className="rounded-t-[4px] bg-[#9b87e8]" style={{ height: `${r * 11}px` }} />}
              <div className={`bg-[#4a2fbf] ${r ? "" : "rounded-t-[4px]"}`} style={{ height: `${c * 11}px` }} />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex gap-[3px] font-mono text-[10px] text-muted tnum" aria-hidden>
          {bars.map((_, i) => (
            <span key={i} className="flex-1 text-center">
              D{i + 1}
            </span>
          ))}
        </div>
        <div className="mt-4 flex h-2 gap-[2px] overflow-hidden rounded-full">
          <div className="w-[46%] bg-[#4a2fbf]" />
          <div className="w-[22%] bg-[#9b87e8]" />
          <div className="flex-1 bg-line" />
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
          <span>Claimed 46%</span>
          <span>Reserved for returns 22%</span>
          <span>Unallocated 32%</span>
        </div>
      </div>
    </div>
  );
}

/** Small example visual for the "For users" column. */
export function UserQuestVisual() {
  return (
    <div className="card mt-8 p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[13px] font-medium text-ink-2">
          <span className="grid size-6 place-items-center rounded-md bg-lavender text-[11px] font-semibold text-lavender-ink">L</span>
          QIELend <BadgeCheck className="size-4 text-brand" aria-label="Verified partner" />
        </span>
        <span className="rounded-md bg-sunken px-2 py-1 text-[12px] font-medium text-ink-2">Example</span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold">Supply QUSDC on QIELend</p>
          <p className="text-[13px] text-muted">Supply at least $10 of QUSDC</p>
        </div>
        <p className="shrink-0 font-mono text-lg font-medium tnum">
          3 <span className="text-[12px] text-muted">QUSDC</span>
        </p>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-lg bg-success-tint px-3 py-2 text-[13px] font-medium text-success">
        <Check className="size-4" strokeWidth={2.5} aria-hidden /> Action verified · 0.90 QUSDC claimable
      </div>
    </div>
  );
}

/** Small example visual for the "For dApps" column. */
export function DappMetricVisual() {
  return (
    <div className="card mt-8 flex items-center justify-between gap-4 border-brand/30 bg-lavender/40 p-4">
      <div>
        <p className="text-[12px] font-medium text-lavender-ink">Cost per retained user</p>
        <p className="mt-1 font-mono text-[28px] leading-none font-medium tnum">$3.42</p>
        <p className="mt-1.5 text-[12px] text-ink-2">Spend ÷ users who came back</p>
      </div>
      <div className="text-right text-[12px] text-ink-2 tnum">
        <p><span className="font-mono font-medium text-ink">68</span> completed</p>
        <p><span className="font-mono font-medium text-ink">26</span> came back</p>
        <span className="mt-2 inline-block rounded-md bg-surface px-2 py-1 font-medium text-ink-2">Example</span>
      </div>
    </div>
  );
}
