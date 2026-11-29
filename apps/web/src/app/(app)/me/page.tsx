"use client";

import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Gift, Wallet } from "lucide-react";
import { POINTS_FORMULA_TEXT } from "@uplora/shared";
import { ErrorState } from "@/components/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { explorerTx, fmtDate, fmtToken, shortAddr } from "@/lib/format";
import { useUser, type CampaignJson } from "@/lib/queries";
import { useWallet } from "@/lib/wallet";

export default function MePage() {
  const w = useWallet();
  const q = useUser(w.address);

  if (!w.address)
    return (
      <EmptyState
        icon={Wallet}
        title="Connect to see your rewards"
        body="Your quests, claims and points are read from QIE Mainnet for the connected wallet."
        action={<Button onClick={w.connect} loading={w.connecting}>Connect wallet</Button>}
      />
    );
  if (q.isLoading)
    return (
      <div className="space-y-4">
        <div className="skeleton h-24" />
        <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-24" />)}</div>
        <div className="skeleton h-64" />
      </div>
    );
  if (q.isError) return <ErrorState message={q.error.message} onRetry={() => q.refetch()} />;
  const d = q.data!;
  const byCampaign = new Map(d.campaigns.map((c: CampaignJson) => [c.id, c]));
  const inProgress = d.campaigns.filter((c) => !d.claims.some((x) => x.campaignId === c.id && x.stage === 1));

  return (
    <div>
      <div className="card flex flex-wrap items-center gap-4 p-5">
        <div className="grid size-12 place-items-center rounded-xl bg-lavender font-mono text-sm font-semibold text-lavender-ink">{w.address.slice(2, 4).toUpperCase()}</div>
        <div className="min-w-0">
          <p className="font-mono text-[15px] font-medium tnum">{shortAddr(w.address)}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
            {d.qieIdHolder ? (
              <><BadgeCheck className="size-4 text-brand" /> QIE ID holder</>
            ) : d.qieIdHolder === false ? (
              <>No QIE ID · <a href="https://id.qie.digital/" target="_blank" rel="noopener noreferrer" className="font-medium text-brand hover:underline">Get one</a></>
            ) : (
              "QIE ID status unavailable"
            )}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="card p-4 sm:p-5">
          <p className="text-[12px] text-muted">Points</p>
          <p className="mt-1.5 font-mono text-metric font-medium tnum">{d.points.toLocaleString()}</p>
        </div>
        <div className="card p-4 sm:p-5">
          <p className="text-[12px] text-muted">Earned</p>
          <p className="mt-1.5 font-mono text-metric font-medium text-success tnum">{fmtToken(d.earned)}</p>
          <p className="text-[12px] text-muted">QUSDC</p>
        </div>
        <div className="card p-4 sm:p-5">
          <p className="text-[12px] text-muted">Quests</p>
          <p className="mt-1.5 font-mono text-metric font-medium tnum">{d.campaigns.length}</p>
        </div>
      </div>
      <p className="mt-2 text-[12px] text-muted">{POINTS_FORMULA_TEXT}</p>

      {inProgress.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold">Waiting for your return</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {inProgress.map((c) => (
              <Link key={c.id} href={`/quests/${c.id}`} className="card flex items-center justify-between gap-3 p-4 hover:shadow-[var(--shadow-raised)]">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{c.metadata?.title}</span>
                  <span className="text-[12px] text-muted">Retention reward still to unlock</span>
                </span>
                <Badge tone="pending" className="whitespace-nowrap">In progress</Badge>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-sm font-semibold">Reward history</h2>
        {d.claims.length === 0 ? (
          <div className="mt-3">
            <EmptyState icon={Gift} title="No rewards yet" body="Complete a quest and your claims show up here with links to the explorer." action={<ButtonLink href="/quests">Explore quests</ButtonLink>} />
          </div>
        ) : (
          <ul className="card mt-3 divide-y divide-line">
            {d.claims.map((x) => (
              <li key={x.txHash + x.stage} className="flex items-center gap-3 px-4 py-3.5">
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${x.stage === 1 ? "bg-success-tint text-success" : "bg-lavender text-brand"}`}>
                  <Gift className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{byCampaign.get(x.campaignId)?.metadata?.title ?? `Campaign #${x.campaignId}`}</p>
                  <p className="text-[12px] text-muted">{x.stage === 0 ? "Completion" : "Retention"} · {fmtDate(x.timestamp)}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-medium text-success tnum">+{fmtToken(x.amount)}</p>
                  <a href={explorerTx(x.txHash)} target="_blank" rel="noopener noreferrer" className="-my-2 inline-flex min-h-11 min-w-11 items-center justify-end gap-0.5 text-[12px] text-brand hover:underline md:min-h-0">
                    Tx <ArrowUpRight className="size-3" />
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
