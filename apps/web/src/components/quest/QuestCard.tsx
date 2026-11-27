"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { BadgeCheck, Clock, Repeat2, ShieldAlert, UserCheck } from "lucide-react";
import { campaignView, STATUS_LABEL } from "@/lib/campaign";
import type { CampaignJson } from "@/lib/queries";
import { Badge } from "../ui/Badge";

export function QuestCard({ c }: { c: CampaignJson }) {
  const v = campaignView(c);
  const st = STATUS_LABEL[v.status];
  return (
    <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
      <Link
        href={`/quests/${c.id}`}
        className="card group flex h-full flex-col p-5 transition-shadow duration-200 hover:shadow-[var(--shadow-raised)]"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-ink-2">
            <span className="grid size-6 shrink-0 place-items-center rounded-md bg-lavender text-[11px] font-semibold text-lavender-ink">
              {v.partnerName.slice(0, 1).toUpperCase()}
            </span>
            <span className="truncate">{v.partnerName}</span>
            {v.partnerVerified ? (
              <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Verified partner" />
            ) : (
              <ShieldAlert className="size-4 shrink-0 text-pending" aria-label="Unverified partner link" />
            )}
          </span>
          <Badge tone={st.tone}>{st.label}</Badge>
        </div>

        <h3 className="mt-4 text-[17px] leading-snug font-semibold tracking-[-0.01em] text-ink group-hover:text-brand">{v.title}</h3>
        <p className="mt-1 text-sm text-muted">{v.action}</p>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-[12px] text-muted">Total reward</p>
            <p className="font-mono text-[22px] leading-none font-medium tnum">
              {v.reward} <span className="text-[13px] text-muted">QUSDC</span>
            </p>
          </div>
          <div className="text-right text-[12px] text-muted">
            <p className="tnum">
              <span className="font-medium text-ink-2">{v.completion}</span> now ·{" "}
              <span className="font-medium text-ink-2">{v.retention}</span> on return
            </p>
          </div>
        </div>

        {/* split bar */}
        <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden>
          <div className="bg-brand" style={{ width: `${v.completionPct}%` }} />
          <div className="bg-lavender-2" style={{ width: `${100 - v.completionPct}%` }} />
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-5 text-[12px] text-muted">
          <span className={`inline-flex items-center gap-1 ${v.endsSoon ? "text-pending" : ""}`}>
            <Clock className="size-3.5" aria-hidden /> {v.timeLeft}
          </span>
          <span className="inline-flex items-center gap-1">
            <Repeat2 className="size-3.5" aria-hidden /> Return after {v.retentionWindow}
          </span>
          {v.requiresQieId && (
            <span className="inline-flex items-center gap-1">
              <UserCheck className="size-3.5" aria-hidden /> QIE ID
            </span>
          )}
        </div>
      </Link>
    </motion.div>
  );
}

export function QuestCardSkeleton() {
  return (
    <div className="card p-5">
      <div className="flex justify-between">
        <div className="skeleton h-6 w-28" />
        <div className="skeleton h-6 w-14" />
      </div>
      <div className="skeleton mt-5 h-5 w-3/4" />
      <div className="skeleton mt-2 h-4 w-1/2" />
      <div className="skeleton mt-6 h-7 w-32" />
      <div className="skeleton mt-3 h-1.5 w-full" />
      <div className="skeleton mt-6 h-4 w-2/3" />
    </div>
  );
}
