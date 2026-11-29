"use client";

import { Trophy } from "lucide-react";
import { POINTS_FORMULA_TEXT } from "@uplora/shared";
import { ErrorState } from "@/components/ErrorState";
import { NotDeployed } from "@/components/NotDeployed";
import { EmptyState } from "@/components/ui/EmptyState";
import { explorerAddress, fmtToken, shortAddr } from "@/lib/format";
import { useLeaderboard } from "@/lib/queries";
import { useWallet } from "@/lib/wallet";

export default function LeaderboardPage() {
  const q = useLeaderboard();
  const w = useWallet();
  return (
    <div>
      <h1 className="font-display text-[40px] leading-none tracking-[-0.01em] md:text-5xl">Leaderboard</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-muted">Ranked by points from verified, on-chain reward claims. {POINTS_FORMULA_TEXT}</p>

      <div className="mt-8">
        {q.isLoading ? (
          <div className="space-y-2">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-14" />)}</div>
        ) : q.isError ? (
          <ErrorState message={q.error.message} onRetry={() => q.refetch()} />
        ) : !q.data?.deployed ? (
          <NotDeployed />
        ) : q.data.rows.length === 0 ? (
          <EmptyState icon={Trophy} title="No one on the board yet" body="The first verified claim puts its wallet at the top." />
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[12px] text-muted">
                  <th className="w-14 px-4 py-3 font-medium">#</th>
                  <th className="px-3 py-3 font-medium">Wallet</th>
                  <th className="hidden px-3 py-3 text-right font-medium sm:table-cell">Returns</th>
                  <th className="hidden px-3 py-3 text-right font-medium sm:table-cell">Earned</th>
                  <th className="px-4 py-3 text-right font-medium">Points</th>
                </tr>
              </thead>
              <tbody>
                {q.data.rows.map((r, i) => {
                  const me = w.address === r.user;
                  return (
                    <tr key={r.user} className={`border-t border-line ${me ? "bg-lavender/50" : ""}`}>
                      <td className="px-4 py-3.5">
                        <span className={`grid size-7 place-items-center rounded-lg font-mono text-[12px] font-semibold tnum ${i < 3 ? "bg-ink text-white" : "bg-sunken text-ink-2"}`}>{i + 1}</span>
                      </td>
                      <td className="px-3 py-3.5">
                        <a href={explorerAddress(r.user)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-mono text-[13px] hover:text-brand md:min-h-0">{shortAddr(r.user)}</a>
                        {me && <span className="ml-2 text-[12px] font-medium text-brand">You</span>}
                      </td>
                      <td className="hidden px-3 py-3.5 text-right font-mono tnum sm:table-cell">{r.retained}</td>
                      <td className="hidden px-3 py-3.5 text-right font-mono tnum sm:table-cell">{fmtToken(r.earned)}</td>
                      <td className="px-4 py-3.5 text-right font-mono font-medium tnum">{r.points.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="mt-4 text-[12px] text-muted">Names show as wallet addresses. QIE ID names have no on-chain reverse lookup yet, so we don&apos;t guess them.</p>
    </div>
  );
}
