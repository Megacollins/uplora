"use client";

import { useStats } from "@/lib/queries";
import { fmtToken } from "@/lib/format";

/** Real platform numbers from escrow events. Renders nothing until there is something real to show. */
export function LiveStats() {
  const q = useStats();
  const d = q.data;
  if (!d?.deployed || !d.completions) return null;
  const items = [
    ["Campaigns funded", String(d.campaigns)],
    ["Verified completions", String(d.completions)],
    ["Users who came back", String(d.retained)],
    ["QUSDC paid to users", fmtToken(d.rewardsPaid ?? "0")],
  ];
  return (
    <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
      {items.map(([k, v]) => (
        <div key={k} className="bg-surface px-5 py-4">
          <p className="font-mono text-2xl font-medium tnum">{v}</p>
          <p className="mt-0.5 text-[12px] text-muted">{k}</p>
        </div>
      ))}
      <p className="col-span-full bg-surface px-5 pb-3 text-[11px] text-faint">Live from QIE Mainnet</p>
    </div>
  );
}
