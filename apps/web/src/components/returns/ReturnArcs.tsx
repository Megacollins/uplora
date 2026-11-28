"use client";

import { useState } from "react";
import { shortAddr } from "@/lib/format";
import type { ParticipantJson } from "@/lib/queries";

/**
 * One U-shaped arc per real participant, drawn like the uplora logo.
 * Violet arc with an arrowhead: the user came back (retention claim on-chain).
 * Grey, unfinished arc: completed, not back yet.
 * Arcs draw in once on load (stroke-dashoffset, 600ms, 40ms stagger); reduced motion skips the animation.
 */
export function ReturnArcs({
  participants,
  loading,
  caption = true,
  size = "md",
}: {
  participants: ParticipantJson[] | null | undefined;
  loading?: boolean;
  caption?: boolean;
  size?: "md" | "sm";
}) {
  const [tip, setTip] = useState<{ p: ParticipantJson; x: number; y: number } | null>(null);
  const w = size === "sm" ? 26 : 34;

  if (loading) {
    return (
      <div className="flex min-h-40 items-center justify-center" aria-label="Loading participants">
        <div className="skeleton h-24 w-2/3" />
      </div>
    );
  }

  if (!participants || participants.length === 0) {
    return (
      <div className="flex min-h-40 flex-col items-center justify-center text-center">
        <svg viewBox="0 0 40 48" width={w * 1.4} aria-hidden className="text-line-strong">
          <path d="M8 10 V27 a12 12 0 0 0 24 0 V8" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" />
        </svg>
        <p className="mt-3 text-[15px] font-medium">No returns yet. Be the first.</p>
        <p className="mt-1 text-[13px] text-muted">Each user who completes a quest shows up here as an arc.</p>
      </div>
    );
  }

  return (
    <div className="relative">
      <ul className="flex flex-wrap justify-center gap-x-1.5 gap-y-2" aria-label="Participants">
        {participants.map((p, i) => {
          const back = p.returnedAt !== null;
          const who = p.qieId ? `QIE ID holder ${shortAddr(p.user)}` : shortAddr(p.user);
          const label = back ? `${who} came back to ${p.dApp} after ${p.hoursAway}h` : `${who} completed on ${p.dApp}, not back yet`;
          return (
            <li key={`${p.campaignId}:${p.user}`}>
              <button
                type="button"
                aria-label={label}
                className="group block rounded-md p-0.5 outline-offset-1 transition-transform duration-150 hover:-translate-y-0.5"
                onMouseEnter={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const box = e.currentTarget.closest("ul")!.getBoundingClientRect();
                  setTip({ p, x: r.left - box.left + r.width / 2, y: r.top - box.top });
                }}
                onFocus={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const box = e.currentTarget.closest("ul")!.getBoundingClientRect();
                  setTip({ p, x: r.left - box.left + r.width / 2, y: r.top - box.top });
                }}
                onMouseLeave={() => setTip(null)}
                onBlur={() => setTip(null)}
              >
                <svg viewBox="0 0 40 48" width={w} height={w * 1.2} aria-hidden className="overflow-visible">
                  {back ? (
                    <g stroke="var(--color-brand)" strokeWidth="2.25" fill="none" strokeLinecap="round" strokeLinejoin="round">
                      <path className="arc-draw" style={{ animationDelay: `${i * 40}ms` }} pathLength={1} d="M8 10 V27 a12 12 0 0 0 24 0 V7" />
                      <path className="arc-draw" style={{ animationDelay: `${i * 40 + 300}ms` }} pathLength={1} d="M27 12 L32 7 L37 12" />
                    </g>
                  ) : (
                    <path
                      className="arc-draw"
                      style={{ animationDelay: `${i * 40}ms` }}
                      pathLength={1}
                      d="M8 10 V27 a12 12 0 0 0 24 0 V20"
                      stroke="var(--color-line-strong)"
                      strokeWidth="2.25"
                      fill="none"
                      strokeLinecap="round"
                    />
                  )}
                </svg>
              </button>
            </li>
          );
        })}
      </ul>
      {tip && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-20 w-max max-w-[240px] -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-surface px-3 py-2 text-left text-[12px] shadow-[var(--shadow-raised)]"
          style={{ left: tip.x, top: tip.y - 6 }}
        >
          <p className="font-mono font-medium tnum">
            {shortAddr(tip.p.user)}
            {tip.p.qieId && <span className="ml-1.5 font-sans text-[11px] font-medium text-brand">QIE ID</span>}
          </p>
          <p className="mt-0.5 text-muted">{tip.p.dApp}</p>
          <p className="mt-0.5 font-medium">
            {tip.p.returnedAt !== null ? (
              <>
                Came back after <span className="font-mono tnum">{tip.p.hoursAway}h</span>
              </>
            ) : (
              <span className="text-muted">Not back yet</span>
            )}
          </p>
        </div>
      )}
      {caption && <p className="mt-5 text-center text-[13px] text-muted">Every arc is a real user. Violet ones came back.</p>}
    </div>
  );
}
