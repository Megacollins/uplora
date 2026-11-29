import { Repeat2 } from "lucide-react";
import { explorerTx, fmtToken, shortAddr } from "@/lib/format";
import type { ParticipantJson } from "@/lib/queries";

/**
 * Slow ticker of return events only (retention claims), never plain completions.
 * Pauses on hover and focus; with reduced motion it becomes a static, scrollable row.
 */
export function ReturnFeed({ feed }: { feed: ParticipantJson[] | null | undefined }) {
  if (!feed || feed.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line-strong bg-surface/60 px-5 py-4 text-center sm:flex-row sm:gap-4">
        <span className="relative grid size-8 place-items-center rounded-full bg-lavender text-brand" aria-hidden>
          <Repeat2 className="size-4" strokeWidth={1.5} />
          <span className="absolute inset-0 animate-ping rounded-full border border-brand/30 [animation-duration:3s]" />
        </span>
        <p className="text-[13px] text-ink-2">
          <span className="font-medium">No returns yet. Be the first.</span>{" "}
          <span className="text-muted">Each user who comes back appears here, live.</span>
        </p>
      </div>
    );
  }
  const items = feed.map((p) => (
    <a
      key={`${p.campaignId}:${p.user}`}
      href={p.returnTx ? explorerTx(p.returnTx) : undefined}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex shrink-0 items-center gap-2 px-5 text-[13px] whitespace-nowrap text-ink-2 hover:text-ink"
    >
      <Repeat2 className="size-3.5 text-brand" strokeWidth={1.5} aria-hidden />
      <span className="font-mono tnum">{shortAddr(p.user)}</span>
      {p.qieId && <span className="text-[11px] font-medium text-brand">QIE ID</span>}
      <span>
        came back to {p.dApp} after <span className="font-mono tnum">{p.hoursAway}h</span>
      </span>
      <span className="font-mono font-medium text-brand tnum">+{fmtToken(p.returnAmount ?? "0")} QUSDC</span>
    </a>
  ));
  return (
    <div className="ticker group relative overflow-hidden rounded-2xl border border-line bg-surface py-3.5" aria-label="Recent returns">
      <div className="ticker-track flex w-max">
        <div className="flex">{items}</div>
        <div className="flex" aria-hidden>
          {items}
        </div>
      </div>
    </div>
  );
}
