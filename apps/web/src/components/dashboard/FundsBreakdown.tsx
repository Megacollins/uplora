import type { CampaignStatsJson } from "@/lib/queries";
import { fmtToken } from "@/lib/format";

/**
 * Where the money is: allocated (in escrow), spent (paid to users), reserved (owed to
 * returning users), refundable (available) and fees. One horizontal bar, then the numbers.
 */
export function FundsBreakdown({ s }: { s: CampaignStatsJson }) {
  const deposited = Number(s.deposited) || 1;
  const parts = [
    { key: "paid", label: "Claimed by users", value: Number(s.paid), color: "#4a2fbf" },
    { key: "reserved", label: "Reserved for returning users", value: Number(s.reserved), color: "#9b87e8" },
    { key: "refunded", label: "Refunded", value: Number(s.refunded), color: "#9a96a8" },
    { key: "available", label: "Unallocated (refundable after end)", value: Number(s.available), color: "#e8e5ee" },
  ];
  return (
    <div>
      <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-sunken" role="img" aria-label="Budget breakdown">
        {parts.map((p) =>
          p.value > 0 ? <div key={p.key} style={{ width: `${(p.value / deposited) * 100}%`, background: p.color }} title={`${p.label}: ${fmtToken(String(p.value))} QUSDC`} /> : null,
        )}
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <Row label="Funded (incl. fee)" value={s.funded} />
        <Row label="Platform fee" value={s.fees} />
        <Row label="Allocated to escrow" value={s.deposited} strong />
        {parts.map((p) => (
          <Row key={p.key} label={p.label} value={String(p.value)} swatch={p.color} />
        ))}
      </dl>
    </div>
  );
}

function Row({ label, value, swatch, strong }: { label: string; value: string; swatch?: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-2">
      <dt className="flex items-center gap-2 text-muted">
        {swatch && <span className="size-2.5 rounded-sm border border-line" style={{ background: swatch }} />}
        {label}
      </dt>
      <dd className={`font-mono tnum ${strong ? "font-medium text-ink" : "text-ink-2"}`}>{fmtToken(value)} QUSDC</dd>
    </div>
  );
}
