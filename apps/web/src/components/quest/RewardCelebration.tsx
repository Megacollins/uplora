"use client";

import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { ExternalLink } from "lucide-react";
import { useEffect } from "react";
import { explorerTx } from "@/lib/format";
import { Button } from "../ui/Button";

/** Shown after a claim lands: a drawn checkmark and the amount ticking up into the balance. */
export function RewardCelebration({
  open,
  amount,
  stage,
  txHash,
  onClose,
}: {
  open: boolean;
  amount: number;
  stage: 0 | 1;
  txHash?: string;
  onClose: () => void;
}) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => v.toFixed(2));
  useEffect(() => {
    if (!open) return;
    mv.set(0);
    const c = animate(mv, amount, { duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.35 });
    return () => c.stop();
  }, [open, amount, mv]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[55] grid place-items-center bg-ink/30 p-4 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reward-title"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-sm rounded-2xl border border-line bg-surface p-7 text-center shadow-[var(--shadow-pop)]"
          >
            <svg viewBox="0 0 56 56" className="mx-auto size-14" aria-hidden>
              <motion.circle
                cx="28"
                cy="28"
                r="26"
                fill="var(--color-success-tint)"
                stroke="var(--color-success)"
                strokeWidth="2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              />
              <motion.path
                d="M17 29l7 7 15-16"
                fill="none"
                stroke="var(--color-success)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.3, delay: 0.3, ease: "easeOut" }}
              />
            </svg>
            <p id="reward-title" className="mt-4 text-sm text-muted">
              {stage === 0 ? "Completion reward claimed" : "Retention reward claimed"}
            </p>
            <p className="mt-1 font-mono text-4xl font-medium text-success tnum">
              +<motion.span>{text}</motion.span>
            </p>
            <p className="text-sm text-muted">QUSDC sent to your wallet</p>
            {stage === 0 && (
              <p className="mt-4 rounded-lg bg-lavender px-3 py-2 text-[13px] text-lavender-ink">
                Come back after the retention window to unlock the rest.
              </p>
            )}
            <div className="mt-6 flex flex-col gap-2">
              <Button onClick={onClose}>Done</Button>
              {txHash && (
                <a
                  href={explorerTx(txHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 text-[13px] font-medium text-brand hover:underline"
                >
                  View transaction <ExternalLink className="size-3" />
                </a>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
