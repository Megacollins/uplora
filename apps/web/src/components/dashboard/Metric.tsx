"use client";

import { animate, useInView, useMotionValue, useTransform, motion } from "framer-motion";
import { useEffect, useRef } from "react";

/** Metric tile with a count-up on first view. Pass `format` for currency / percent. */
export function Metric({
  label,
  value,
  format = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 0 }),
  hint,
  emphasis,
  empty,
}: {
  label: string;
  value: number | null;
  format?: (n: number) => string;
  hint?: string;
  emphasis?: boolean;
  empty?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    if (!inView || value === null) return;
    const c = animate(mv, value, { duration: 0.8, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [inView, value, mv]);

  return (
    <div ref={ref} className={`card p-4 sm:p-5 ${emphasis ? "border-brand/30 bg-lavender/40" : ""}`}>
      <p className={`text-[12px] font-medium ${emphasis ? "text-lavender-ink" : "text-muted"}`}>{label}</p>
      <p className="mt-2 font-mono text-metric font-medium tnum">{value === null ? <span className="text-faint">{empty ?? "—"}</span> : <motion.span>{text}</motion.span>}</p>
      {hint && <p className="mt-1 text-[12px] text-muted">{hint}</p>}
    </div>
  );
}
