"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useId, useState } from "react";

const QA: { q: string; a: string }[] = [
  {
    q: "Who pays gas?",
    a: "Everyone pays QIE gas for their own transactions. Users pay for the dApp action itself and for each reward claim. dApps pay for creating, funding and managing a campaign. On QIE that's a fraction of a cent per transaction. Uplora doesn't sponsor or add to gas.",
  },
  {
    q: "What happens if a campaign runs out of budget?",
    a: "New completions stop, and the quest shows as filled. Users who already completed are safe: their retention reward was reserved from the budget when they claimed the first share, so it's always there when they come back. The dApp can top up a running campaign at any time.",
  },
  {
    q: "Is my wallet safe?",
    a: "Uplora never holds your keys and never asks for your recovery phrase. Rewards come from an on-chain escrow contract and always go to the wallet the claim was approved for. You don't grant Uplora any token approvals. You just sign the claim transaction in your own wallet.",
  },
  {
    q: "Why is the reward split 30/70?",
    a: "The goal is users who come back, not one-off clicks. A smaller share on completion gets you started, and the larger share pays out when you repeat the action after the retention window. 30/70 is the default; each dApp can set its own split.",
  },
  {
    q: "How long does verification take?",
    a: "Usually seconds. Uplora reads QIE Mainnet directly and counts an action once it has 2 block confirmations, about 7 seconds. The quest page checks automatically. The first check on a long-running campaign scans its whole history and can take up to about 30 seconds.",
  },
];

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
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <p className="px-5 pb-5 text-[15px] leading-relaxed text-ink-2 sm:px-6">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
