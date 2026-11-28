"use client";

import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { LINKS } from "@uplora/shared";

const QA: { q: string; a: string; link?: { lead: string; label: string; href: string } }[] = [
  {
    q: "What is Uplora?",
    a: "A quest platform on QIE Mainnet that pays for users who come back, not clicks. dApps fund campaigns in QUSDC. You earn 30% of the reward for a verified on-chain action, and the other 70% when you return after the retention window and do it again.",
  },
  {
    q: "How are actions verified?",
    a: "Uplora reads QIE Mainnet directly. It finds your transaction in the dApp's own events, checks it against the campaign's rules, prices it in USD with QIE Oracle and waits for 2 block confirmations. Then the verifier signs a claim for your wallet, and the escrow contract pays each stage only once. No forms, screenshots or social tasks.",
  },
  {
    q: "When do I get the 70%?",
    a: "After the retention window set by the campaign, for example 24 hours after your first action. Once it opens, repeat the action and claim. The quest page shows a live countdown, and you have until the campaign ends plus the window plus 24 hours to come back.",
  },
  {
    q: "Who funds rewards?",
    a: "The dApp running the campaign. It deposits QUSDC into the Uplora escrow contract, and a platform fee (currently 5%) is taken when funds go in. When you complete, your 70% is reserved for you, so it can't be paid to someone else. Budget nobody earned goes back to the dApp after the campaign.",
  },
  {
    q: "Is my wallet safe?",
    a: "Uplora never holds your keys and never asks for your recovery phrase. Rewards come from an on-chain escrow contract and always go to the wallet the claim was approved for. You don't grant Uplora any token approvals. You just sign the claim transaction in your own wallet.",
    link: { lead: "Don't have QIE Wallet yet?", label: "Get QIE Wallet", href: LINKS.qieWallet },
  },
];

/** Accessible accordion: buttons with aria-expanded/aria-controls, CSS-only height transition (respects reduced motion). */
export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
      {QA.map((item, i) => {
        const isOpen = open === i;
        const btnId = `${base}-q${i}`;
        const panelId = `${base}-a${i}`;
        return (
          <div key={item.q}>
            <h3>
              <button
                id={btnId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-medium hover:bg-sunken/50 sm:px-6"
              >
                {item.q}
                <Plus className={`size-4 shrink-0 text-muted transition-transform duration-200 ${isOpen ? "rotate-45" : ""}`} aria-hidden />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              hidden={!isOpen}
              className="grid grid-rows-[1fr] transition-[grid-template-rows] duration-200 ease-[var(--ease-out)]"
            >
              <div className="overflow-hidden px-5 pb-5 text-[15px] leading-relaxed text-ink-2 sm:px-6">
                <p>{item.a}</p>
                {item.link && (
                  <p className="mt-2">
                    {item.link.lead}{" "}
                    <a href={item.link.href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand underline-offset-2 hover:underline">
                      {item.link.label}
                    </a>
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
