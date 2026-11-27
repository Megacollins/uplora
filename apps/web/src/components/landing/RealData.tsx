"use client";

import { BadgeCheck } from "lucide-react";
import { partnerVerification } from "@uplora/shared";
import { fmtToken } from "@/lib/format";
import { useStats } from "@/lib/queries";

/** Real metrics from escrow events. Renders only once at least one completion exists on mainnet. */
export function LiveMetricsStrip() {
  const { data: d } = useStats();
  if (!d?.deployed || !d.completions) return null;
  const items: [string, string][] = [
    ["Completions", String(d.completions)],
    ["Retained users", String(d.retained ?? 0)],
    ["QUSDC paid", fmtToken(d.rewardsPaid ?? "0")],
    ["Cost per retained user", d.costPerRetainedUser ? `$${fmtToken(d.costPerRetainedUser)}` : "—"],
  ];
  return (
    <div className="card mb-6 p-4">
      <p className="flex items-center gap-1.5 text-[12px] font-medium text-success">
        <span className="size-1.5 rounded-full bg-success" aria-hidden /> Live on QIE Mainnet
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[12px] text-muted">{k}</dt>
            <dd className="mt-0.5 font-mono text-lg font-medium tnum">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** "Campaigns from" strip. Renders only when at least one real campaign exists. */
export function PartnerStrip() {
  const { data: d } = useStats();
  const partners = d?.deployed ? (d.partners ?? []) : [];
  if (partners.length === 0) return null;
  return (
    <div className="mx-auto mt-12 max-w-4xl text-center">
      <p className="text-[12px] font-medium tracking-wide text-muted uppercase">Campaigns from</p>
      <ul className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {partners.map((p) => {
          const v = partnerVerification(p.url);
          return (
            <li key={p.name} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-ink-2">
              {p.name}
              {v.verified && <BadgeCheck className="size-4 text-brand" aria-label="Verified partner" />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
