import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { ReturnReceiptCard } from "@/components/quest/ReturnReceipt";
import { explorerTx, fmtDate, fmtToken, shortAddr } from "@/lib/format";
import { getReceipt } from "@/lib/server";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string; user: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, user } = await params;
  const r = await getReceipt(id, user).catch(() => null);
  if (!r) return { title: "Return receipt · Uplora" };
  const title = `Came back to ${r.dApp} after ${r.hoursAway}h · Uplora`;
  const description = `${shortAddr(r.user)} earned ${fmtToken(r.earned)} QUSDC on "${r.quest}", paid from an on-chain escrow on QIE Mainnet.`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

export default async function ReceiptPage({ params }: Props) {
  const { id, user } = await params;
  const r = await getReceipt(id, user).catch(() => null);
  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/quests/${id}`} className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" strokeWidth={1.5} /> Back to quest
      </Link>
      {r ? (
        <>
          <h1 className="mt-2 font-display text-[38px] leading-[1.05] md:text-[48px]">
            Came back to {r.dApp} after <span className="font-mono text-[0.8em] tnum">{r.hoursAway}h</span>.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
            <span className="font-mono tnum">{shortAddr(r.user)}</span> earned <span className="font-mono font-medium text-brand tnum">{fmtToken(r.earned)} QUSDC</span> on
            &ldquo;{r.quest}&rdquo;. Return claimed {fmtDate(r.returnedAt)} ·{" "}
            <a href={explorerTx(r.returnTx)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
              View tx <ExternalLink className="size-3" strokeWidth={1.5} />
            </a>
          </p>
          <div className="mt-8">
            <ReturnReceiptCard campaignId={id} user={r.user} dApp={r.dApp} hoursAway={r.hoursAway} earned={fmtToken(r.earned)} />
          </div>
        </>
      ) : (
        <div className="card mt-6 p-8 text-center">
          <p className="text-[15px] font-medium">No return receipt yet.</p>
          <p className="mt-1 text-sm text-muted">A receipt appears once this wallet has claimed the return reward for this quest on QIE Mainnet.</p>
        </div>
      )}
    </div>
  );
}
