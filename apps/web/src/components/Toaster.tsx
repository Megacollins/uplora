"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, CircleAlert, ExternalLink, Loader2, X } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { explorerTx } from "@/lib/format";

type Tone = "success" | "error" | "pending" | "info";
type Toast = { id: number; tone: Tone; title: string; body?: string; tx?: string; link?: { href: string; label: string } };
type Api = {
  push: (t: Omit<Toast, "id">) => number;
  update: (id: number, t: Partial<Omit<Toast, "id">>) => void;
  dismiss: (id: number) => void;
};

const Ctx = createContext<Api | null>(null);
let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const schedule = useCallback(
    (id: number, tone: Tone) => {
      if (tone !== "pending") setTimeout(() => dismiss(id), tone === "error" ? 9000 : 6000);
    },
    [dismiss],
  );
  const push = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = ++seq;
      setToasts((xs) => [...xs.slice(-3), { ...t, id }]);
      schedule(id, t.tone);
      return id;
    },
    [schedule],
  );
  const update = useCallback(
    (id: number, t: Partial<Omit<Toast, "id">>) => {
      setToasts((xs) => xs.map((x) => (x.id === id ? { ...x, ...t } : x)));
      if (t.tone) schedule(id, t.tone);
    },
    [schedule],
  );
  const api = useMemo(() => ({ push, update, dismiss }), [push, update, dismiss]);
  // phones: toasts sit at the top and slide down; larger screens: bottom-right, sliding up
  const fromTop = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

  return (
    <Ctx.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 max-md:top-[max(0.75rem,env(safe-area-inset-top))] max-md:bottom-auto sm:right-6 sm:left-auto sm:items-end"
        aria-live="polite"
        role="status"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: fromTop ? -12 : 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: fromTop ? -6 : 6, scale: 0.98, transition: { duration: 0.15 } }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-surface p-3.5 shadow-[var(--shadow-pop)]"
            >
              <span className="mt-0.5">
                {t.tone === "success" && <CheckCircle2 className="size-[18px] text-success" />}
                {t.tone === "error" && <CircleAlert className="size-[18px] text-danger" />}
                {t.tone === "pending" && <Loader2 className="size-[18px] animate-spin text-pending" />}
                {t.tone === "info" && <CircleAlert className="size-[18px] text-brand" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{t.title}</p>
                {t.body && <p className="mt-0.5 text-[13px] text-muted">{t.body}</p>}
                {t.tx && (
                  <a
                    href={explorerTx(t.tx)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-medium text-brand hover:underline"
                  >
                    View on QIE explorer <ExternalLink className="size-3" />
                  </a>
                )}
                {t.link && (
                  <a
                    href={t.link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-medium text-brand hover:underline"
                  >
                    {t.link.label} <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
              <button
                onClick={() => dismiss(t.id)}
                className="grid size-7 place-items-center rounded-md text-faint hover:bg-sunken hover:text-ink"
                aria-label="Dismiss notification"
              >
                <X className="size-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useToast outside ToastProvider");
  return v;
}
