"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { LINKS } from "@uplora/shared";
import { buttonClass } from "../ui/Button";

/** Path of the receipt page and its PNG for one user in one campaign. */
export const receiptPaths = (campaignId: string, user: string) => ({
  page: `/receipt/${campaignId}/${user}`,
  png: `/api/receipts/${campaignId}/${user}`,
});

/** X share link. The receipt page's share image shows the card when the link is posted. */
export function shareOnXUrl({ dApp, hoursAway, earned, campaignId, user }: { dApp: string; hoursAway: number; earned: string; campaignId: string; user: string }) {
  const text = `I came back to ${dApp} after ${hoursAway}h and earned ${earned} QUSDC with @${LINKS.uploraXHandle}, paid from an on-chain escrow on QIE.`;
  const url = `${LINKS.site}${receiptPaths(campaignId, user).page}`;
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
}

function XMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden fill="currentColor">
      <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58L16.67 19.2Z" />
    </svg>
  );
}

/** Receipt preview with "Share on X" and "Download PNG". Only rendered after the retention claim is on-chain. */
export function ReturnReceiptCard(props: { campaignId: string; user: string; dApp: string; hoursAway: number; earned: string; linkToPage?: boolean }) {
  const p = receiptPaths(props.campaignId, props.user);
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-line px-5 py-4">
        <h2 className="text-[15px] font-semibold">Your return receipt</h2>
        <p className="mt-0.5 text-[13px] text-muted">Proof you came back, from your two claims on QIE Mainnet.</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- generated PNG, already sized */}
      <img src={p.png} alt={`Return receipt: came back to ${props.dApp} after ${props.hoursAway}h, earned ${props.earned} QUSDC`} width={1200} height={675} className="block h-auto w-full bg-sunken" />
      <div className="flex flex-col gap-2 p-4 sm:flex-row">
        <a href={shareOnXUrl(props)} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "md", "flex-1")}>
          <XMark /> Share on X
        </a>
        <a href={p.png} download={`uplora-return-receipt-${props.campaignId}.png`} className={buttonClass("secondary", "md", "flex-1")}>
          <Download className="size-4" strokeWidth={1.5} /> Download PNG
        </a>
      </div>
      {props.linkToPage && (
        <p className="px-4 pb-4 text-center text-[12px] text-muted">
          <Link href={p.page} className="font-medium text-brand hover:underline">
            Open receipt page
          </Link>
        </p>
      )}
    </div>
  );
}
