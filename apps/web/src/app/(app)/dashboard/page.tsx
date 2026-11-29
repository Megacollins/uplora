"use client";

import Link from "next/link";
import { ArrowUpRight, Megaphone, Plus, Wallet } from "lucide-react";
import { useMemo } from "react";
import { Metric } from "@/components/dashboard/Metric";
import { ErrorState } from "@/components/ErrorState";
import { NotDeployed } from "@/components/NotDeployed";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { campaignView, STATUS_LABEL } from "@/lib/campaign";
import { fmtPct, fmtToken } from "@/lib/format";
import { useCampaigns } from "@/lib/queries";
import { useWallet } from "@/lib/wallet";

const usd = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: n < 100 ? 2 : 0 });

export default function DashboardPage() {
  const w = useWallet();
  const q = useCampaigns();

  const mine = useMemo(() => (q.data?.campaigns ?? []).filter((c) => w.address && c.owner === w.address), [q.data, w.address]);

  const totals = useMemo(() => {
    const sum = (f: (c: (typeof mine)[number]) => string) => mine.reduce((a, c) => a + BigInt(f(c)), 0n);
    const expenditure = sum((c) => c.stats.expenditure);
    const completions = mine.reduce((a, c) => a + c.stats.completions, 0);
    const retained = mine.reduce((a, c) => a + c.stats.retained, 0);
    return {
      expenditure: Number(expenditure) / 1e6,
      available: Number(sum((c) => c.stats.available)) / 1e6,
      completions,
      retained,
      retentionRate: completions ? retained / completions : null,
      cpr: retained ? Number(expenditure) / 1e6 / retained : null,
    };
  }, [mine]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-brand">dApp growth dashboard</p>
          <h1 className="mt-1 font-display text-[40px] leading-none tracking-[-0.01em] md:text-5xl">Your campaigns</h1>
        </div>
        <ButtonLink href="/dashboard/new">
          <Plus className="size-4" /> New campaign
        </ButtonLink>
      </div>

      {!w.address ? (
        <div className="mt-8">
          <EmptyState
            icon={Wallet}
            title="Connect the wallet that owns your campaigns"
            body="Campaigns belong to the wallet that funded them. Connect it to see spend, retention and cost per retained user."
            action={<Button onClick={w.connect} loading={w.connecting}>Connect wallet</Button>}
          />
        </div>
      ) : q.isLoading ? (
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton h-28" />)}
        </div>
      ) : q.isError ? (
        <div className="mt-8"><ErrorState message={q.error.message} onRetry={() => q.refetch()} /></div>
      ) : !q.data?.deployed ? (
        <div className="mt-8"><NotDeployed /></div>
      ) : mine.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={Megaphone}
            title="No campaigns from this wallet yet"
            body="Launch your first campaign in a few minutes: choose an action, set a reward, fund it in QUSDC."
            action={<ButtonLink href="/dashboard/new"><Plus className="size-4" /> Launch a campaign</ButtonLink>}
          />
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metric label="Cost per retained user" value={totals.cpr} format={(n) => `$${usd(n)}`} emphasis empty="No returns yet" hint="Spend ÷ users who came back" />
            <Metric label="Total spend" value={totals.expenditure} format={(n) => `$${usd(n)}`} hint="Rewards paid + fees" />
            <Metric label="Verified completions" value={totals.completions} />
            <Metric label="Retained users" value={totals.retained} hint={`Retention rate ${fmtPct(totals.retentionRate)}`} />
          </div>

          <div className="card mt-6 overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-sm font-semibold">Campaigns</h2>
              <span className="text-[12px] text-muted tnum">{fmtToken(String(Math.round(totals.available * 1e6)))} QUSDC unallocated</span>
            </div>
            <ul className="divide-y divide-line sm:hidden">
              {mine.map((c) => {
                const v = campaignView(c);
                const st = STATUS_LABEL[v.status];
                return (
                  <li key={c.id}>
                    <Link href={`/dashboard/campaigns/${c.id}`} className="block px-5 py-4 transition-colors hover:bg-sunken/50">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium">{v.title}</p>
                          <p className="text-[12px] text-muted">{v.action}</p>
                        </div>
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </div>
                      <dl className="mt-3 grid grid-cols-3 gap-2 text-[12px]">
                        <div><dt className="text-muted">Completions</dt><dd className="font-mono text-[15px] tnum">{c.stats.completions}</dd></div>
                        <div><dt className="text-muted">Retained</dt><dd className="font-mono text-[15px] tnum">{c.stats.retained}</dd></div>
                        <div><dt className="text-muted">Budget left</dt><dd className="font-mono text-[15px] tnum">{fmtToken(c.stats.available)}</dd></div>
                      </dl>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="text-left text-[12px] text-muted">
                    <th className="px-5 py-3 font-medium">Campaign</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 text-right font-medium">Completions</th>
                    <th className="px-3 py-3 text-right font-medium">Retained</th>
                    <th className="px-3 py-3 text-right font-medium">Retention</th>
                    <th className="px-3 py-3 text-right font-medium">Cost / retained</th>
                    <th className="px-5 py-3 text-right font-medium">Budget left</th>
                  </tr>
                </thead>
                <tbody>
                  {mine.map((c) => {
                    const v = campaignView(c);
                    const st = STATUS_LABEL[v.status];
                    return (
                      <tr key={c.id} className="border-t border-line transition-colors hover:bg-sunken/50">
                        <td className="px-5 py-3.5">
                          <Link href={`/dashboard/campaigns/${c.id}`} className="group inline-flex min-h-11 items-center gap-1 font-medium hover:text-brand md:min-h-0">
                            {v.title} <ArrowUpRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                          </Link>
                          <p className="text-[12px] text-muted">{v.action}</p>
                        </td>
                        <td className="px-3 py-3.5"><Badge tone={st.tone}>{st.label}</Badge></td>
                        <td className="px-3 py-3.5 text-right font-mono tnum">{c.stats.completions}</td>
                        <td className="px-3 py-3.5 text-right font-mono tnum">{c.stats.retained}</td>
                        <td className="px-3 py-3.5 text-right font-mono tnum">{fmtPct(c.stats.retentionRate)}</td>
                        <td className="px-3 py-3.5 text-right font-mono tnum">{c.stats.costPerRetainedUser ? `$${fmtToken(c.stats.costPerRetainedUser)}` : "—"}</td>
                        <td className="px-5 py-3.5 text-right font-mono tnum">{fmtToken(c.stats.available)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
