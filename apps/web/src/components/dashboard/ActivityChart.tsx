"use client";

import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import type { ClaimJson } from "@/lib/queries";

const C_COMPLETION = "#4a2fbf";
const C_RETENTION = "#9b87e8";

type Day = { key: string; label: string; completions: number; retentions: number };

/**
 * Daily verified claims, stacked: completions (first visit) under retentions (return visit).
 * Built from RewardClaimed events only. The participants table below is its table view.
 */
export function ActivityChart({ claims, from, to }: { claims: ClaimJson[]; from: number; to: number }) {
  const days = useMemo(() => {
    const start = new Date(from * 1000);
    start.setUTCHours(0, 0, 0, 0);
    const end = to; // callers pass min(campaign end + window, now)
    const out: Day[] = [];
    for (let t = start.getTime(); t <= end * 1000 && out.length < 60; t += 86_400_000) {
      const d = new Date(t);
      out.push({ key: d.toISOString().slice(0, 10), label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), completions: 0, retentions: 0 });
    }
    const idx = new Map(out.map((d, i) => [d.key, i]));
    for (const c of claims) {
      const i = idx.get(new Date(c.timestamp * 1000).toISOString().slice(0, 10));
      if (i === undefined) continue;
      if (c.stage === 0) out[i].completions++;
      else out[i].retentions++;
    }
    return out;
  }, [claims, from, to]);

  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.completions + d.retentions));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  const H = 180;
  const total = claims.length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">Verified claims per day</h3>
        <div className="flex items-center gap-4 text-[12px] text-ink-2" aria-label="Legend">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: C_COMPLETION }} />Completion</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: C_RETENTION }} />Retention</span>
        </div>
      </div>
      {total === 0 ? (
        <div className="mt-4 grid h-[180px] place-items-center rounded-xl border border-dashed border-line text-[13px] text-muted">
          No claims yet. Bars appear as users complete and return.
        </div>
      ) : (
        <div className="relative mt-4 flex gap-2">
          {/* y axis */}
          <div className="relative w-6 shrink-0 text-right text-[11px] text-faint tnum" style={{ height: H }} aria-hidden>
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: H - (t / top) * H }}>{t}</span>
            ))}
          </div>
          <div className="relative flex-1">
            {ticks.map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-line/70" style={{ top: H - (t / top) * H }} aria-hidden />
            ))}
            <div className="relative flex items-end gap-[2px]" style={{ height: H }} role="img" aria-label={`Daily claims chart, ${total} claims total`}>
              {days.map((d, i) => {
                const ch = (d.completions / top) * H;
                const rh = (d.retentions / top) * H;
                return (
                  <div
                    key={d.key}
                    className="relative flex h-full flex-1 cursor-default flex-col justify-end"
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                  >
                    {hover === i && <div className="absolute inset-0 rounded bg-sunken" aria-hidden />}
                    <div className="relative mx-auto flex w-full max-w-7 flex-col justify-end gap-[2px]">
                      {d.retentions > 0 && (
                        <motion.div initial={{ height: 0 }} animate={{ height: rh }} transition={{ duration: 0.4, delay: i * 0.01 }} className="rounded-t-[4px]" style={{ background: C_RETENTION }} />
                      )}
                      {d.completions > 0 && (
                        <motion.div initial={{ height: 0 }} animate={{ height: ch }} transition={{ duration: 0.4, delay: i * 0.01 }} className={d.retentions ? "" : "rounded-t-[4px]"} style={{ background: C_COMPLETION }} />
                      )}
                    </div>
                    {hover === i && (
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-max -translate-x-1/2 rounded-lg border border-line bg-surface px-3 py-2 text-[12px] shadow-[var(--shadow-raised)]">
                        <p className="font-medium">{d.label}</p>
                        <p className="mt-1 flex items-center gap-1.5 text-ink-2 tnum"><span className="size-2 rounded-sm" style={{ background: C_COMPLETION }} />{d.completions} completions</p>
                        <p className="flex items-center gap-1.5 text-ink-2 tnum"><span className="size-2 rounded-sm" style={{ background: C_RETENTION }} />{d.retentions} retentions</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-faint" aria-hidden>
              <span>{days[0]?.label}</span>
              <span>{days[days.length - 1]?.label}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function niceTicks(max: number): number[] {
  const step = max <= 4 ? 1 : max <= 10 ? 2 : Math.ceil(max / 4 / 5) * 5;
  const out = [0];
  while (out[out.length - 1] < max) out.push(out[out.length - 1] + step);
  return out;
}
