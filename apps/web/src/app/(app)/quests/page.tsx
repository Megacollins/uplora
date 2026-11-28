"use client";

import { Compass, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ErrorState } from "@/components/ErrorState";
import { NotDeployed } from "@/components/NotDeployed";
import { QuestCard, QuestCardSkeleton } from "@/components/quest/QuestCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { campaignView } from "@/lib/campaign";
import { useCampaigns } from "@/lib/queries";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "defi", label: "DeFi" },
  { key: "new", label: "New dApps" },
  { key: "ending", label: "Ending soon" },
  { key: "highest", label: "Highest reward" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export default function DiscoverPage() {
  const q = useCampaigns();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [showEnded, setShowEnded] = useState(false);
  // "new" is relative to when the page opened, so filtering stays pure during render
  const [openedAt] = useState(() => Math.floor(Date.now() / 1000));

  const list = useMemo(() => {
    const all = (q.data?.campaigns ?? []).filter((c) => c.metadata);
    const term = query.trim().toLowerCase();
    let out = all.filter((c) => {
      const v = campaignView(c);
      if (!showEnded && (v.status === "ended" || v.status === "full")) return false;
      if (term && !`${v.title} ${v.partnerName} ${v.action} ${v.description}`.toLowerCase().includes(term)) return false;
      if (filter === "defi") return ["defi", "trading", "lending"].includes(v.category);
      if (filter === "new") return v.category === "new" || openedAt - c.createdAt < 7 * 86400;
      if (filter === "ending") return v.endsSoon;
      return true;
    });
    if (filter === "highest") out = [...out].sort((a, b) => Number(BigInt(b.rewardPerUser) - BigInt(a.rewardPerUser)));
    return out;
  }, [q.data, query, filter, showEnded, openedAt]);

  const liveCount = (q.data?.campaigns ?? []).filter((c) => c.stats.status === "live").length;

  return (
    <div>
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[40px] leading-none tracking-[-0.02em] md:text-[52px]">Quests</h1>
        <p className="mt-2 text-[15px] leading-[1.6] text-muted">
          Use QIE dApps, get paid in QUSDC, and earn the larger share when you come back.
          {q.data?.deployed && <span className="tnum"> {liveCount} live now.</span>}
        </p>
      </div>

      <div className="mt-7 flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative flex-1 md:max-w-sm">
          <span className="sr-only">Search quests</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search quests or dApps"
            className="h-11 w-full rounded-[var(--radius-control)] border border-line bg-surface pr-9 pl-9 text-sm placeholder:text-faint focus:border-brand focus:outline-none"
          />
          {query && (
            <button onClick={() => setQuery("")} className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-faint hover:text-ink" aria-label="Clear search">
              <X className="size-4" />
            </button>
          )}
        </label>
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0 md:pb-0" role="tablist" aria-label="Filter quests">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`h-11 shrink-0 rounded-lg border px-3.5 text-[13px] font-medium transition-colors ${
                filter === f.key ? "border-brand bg-lavender text-lavender-ink" : "border-line bg-surface text-ink-2 hover:border-line-strong"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <label className="flex min-h-11 items-center gap-2 text-[13px] text-muted md:ml-auto">
          <input type="checkbox" checked={showEnded} onChange={(e) => setShowEnded(e.target.checked)} className="size-4 accent-[var(--color-brand)]" />
          Show ended
        </label>
      </div>

      <div className="mt-6">
        {q.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <QuestCardSkeleton key={i} />
            ))}
          </div>
        ) : q.isError ? (
          <ErrorState message={q.error.message} onRetry={() => q.refetch()} />
        ) : !q.data?.deployed ? (
          <NotDeployed />
        ) : list.length === 0 ? (
          <EmptyState
            icon={Compass}
            title={query || filter !== "all" ? "No quests match" : "No live quests right now"}
            body={query || filter !== "all" ? "Try another search or filter." : "New campaigns appear here as soon as a dApp funds one."}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => (
              <QuestCard key={c.id} c={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
