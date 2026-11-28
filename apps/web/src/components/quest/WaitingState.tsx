"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ExternalLink, Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ESCROW_ADDRESS } from "@/lib/chain";
import { explorerAddress, fmtToken } from "@/lib/format";
import { api, type StatsJson } from "@/lib/queries";
import { useCountdown } from "./useCountdown";

/** HH:MM:SS, with hours allowed past 24 so a 48h window reads 47:59:59. */
export function fmtClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s % 60)}`;
}

/**
 * Shown between the completion claim and the return: the reserved amount, the escrow's live QUSDC balance
 * (read from the token contract every 15s) and a live countdown to the retention window.
 * When the countdown hits zero the action button turns violet and pulses once.
 */
export function WaitingState({
  retentionAmt,
  opensAt,
  partnerName,
  partnerUrl,
}: {
  retentionAmt: string;
  opensAt: number | null;
  partnerName: string;
  partnerUrl: string;
}) {
  const remaining = useCountdown(opensAt);
  const open = opensAt !== null && remaining === 0;
  const stats = useQuery({ queryKey: ["stats", "live"], queryFn: () => api<StatsJson>("/api/stats"), refetchInterval: 15_000 });
  const bal = stats.data?.escrowBalance;

  // pulse once, at the moment the window opens while the page is open
  const wasOpen = useRef(open);
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    if (open && !wasOpen.current) setPulse(true);
    wasOpen.current = open;
  }, [open]);

  return (
    <div className="card p-5">
      <p className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
        <Lock className="size-3.5" strokeWidth={1.5} aria-hidden /> Reserved for you
      </p>
      <p className="mt-2 text-[17px] leading-snug font-medium">
        Your <span className="font-mono text-brand tnum">{retentionAmt} QUSDC</span> is waiting in escrow.
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-line px-3.5 py-3">
          <dt className="text-[12px] text-muted">{open ? "Window" : "Window opens in"}</dt>
          <dd className="mt-1 font-mono text-[20px] leading-none font-medium tnum" aria-live="off">
            {open ? <span className="text-brand">Open</span> : opensAt ? fmtClock(remaining) : "—"}
          </dd>
        </div>
        <div className="rounded-xl border border-line px-3.5 py-3">
          <dt className="text-[12px] text-muted">Escrow holds</dt>
          <dd className="mt-1 font-mono text-[20px] leading-none font-medium tnum">
            {ESCROW_ADDRESS && bal != null ? (
              <a href={explorerAddress(ESCROW_ADDRESS)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-brand">
                {fmtToken(bal)} <ExternalLink className="size-3 text-faint" strokeWidth={1.5} aria-label="View escrow on the QIE explorer" />
              </a>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>

      <a
        href={partnerUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-disabled={!open}
        onAnimationEnd={() => setPulse(false)}
        className={`mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] text-sm font-medium transition-colors duration-200 ${
          open ? "bg-brand text-white hover:bg-brand-hover active:scale-[0.98]" : "border border-line-strong text-ink-2 hover:bg-sunken/50"
        } ${pulse ? "pulse-once" : ""}`}
      >
        {open ? `Return to ${partnerName} to unlock` : `Come back to ${partnerName} when the window opens`} <ArrowUpRight className="size-4" strokeWidth={1.5} />
      </a>
      <p className="mt-2 text-center text-[12px] text-muted">
        {open ? "Repeat the action, then claim here." : "Repeat the action after the window opens to claim the rest."}
      </p>
    </div>
  );
}
