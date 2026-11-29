"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck, ChevronDown, Copy, ExternalLink, LogOut, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { explorerAddress, shortAddr } from "@/lib/format";
import { useUser } from "@/lib/queries";
import { LINKS } from "@uplora/shared";
import { NO_WALLET_ERROR, useWallet } from "@/lib/wallet";
import { useToast } from "./Toaster";
import { Button } from "./ui/Button";

export function WalletButton() {
  const w = useWallet();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const user = useUser(w.address);
  const { error, clearError } = w;

  useEffect(() => {
    if (error) {
      toast.push(
        error === NO_WALLET_ERROR
          ? { tone: "error", title: error, link: { href: LINKS.qieWallet, label: "Get QIE Wallet" } }
          : { tone: "error", title: error },
      );
      clearError();
    }
  }, [error, clearError, toast]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);

  if (!w.ready) return <div className="skeleton h-11 w-32 md:h-9" />;

  if (!w.address) {
    if (!w.installed)
      return (
        <a
          href={LINKS.qieWallet}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[13px] font-medium whitespace-nowrap hover:bg-sunken/50 md:h-9"
        >
          <Wallet className="size-4" /> Get QIE Wallet
        </a>
      );
    return (
      <Button size="sm" className="h-11 md:h-9" onClick={w.connect} loading={w.connecting}>
        {!w.connecting && <Wallet className="size-4" />} Connect wallet
      </Button>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface pr-2.5 pl-2.5 text-[13px] font-medium transition-colors hover:border-line-strong md:h-9"
      >
        <span className={`size-2 rounded-full ${w.onQie ? "bg-success" : "bg-pending"}`} aria-hidden />
        <span className="font-mono tnum">{shortAddr(w.address)}</span>
        {user.data?.qieIdHolder && <BadgeCheck className="size-4 text-brand" aria-label="QIE ID holder" />}
        <ChevronDown className={`size-3.5 text-faint transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 z-50 mt-2 w-64 origin-top-right rounded-xl border border-line bg-surface p-1.5 shadow-[var(--shadow-pop)]"
          >
            <div className="px-2.5 py-2">
              <p className="text-[12px] text-muted">
                {w.walletName ?? "Wallet"} · {w.onQie ? "QIE Mainnet" : "Wrong network"}
              </p>
              <p className="mt-0.5 font-mono text-[13px] tnum">{shortAddr(w.address)}</p>
              <p className="mt-1 flex items-center gap-1 text-[12px] text-muted">
                {user.data?.qieIdHolder ? (
                  <>
                    <BadgeCheck className="size-3.5 text-brand" /> QIE ID holder
                  </>
                ) : user.data?.qieIdHolder === false ? (
                  "No QIE ID in this wallet"
                ) : (
                  "Checking QIE ID…"
                )}
              </p>
            </div>
            <div className="my-1 h-px bg-line" />
            <button
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-sunken"
              onClick={() => {
                navigator.clipboard.writeText(w.address!);
                toast.push({ tone: "success", title: "Address copied" });
                setOpen(false);
              }}
            >
              <Copy className="size-4 text-muted" /> Copy address
            </button>
            <a
              role="menuitem"
              href={explorerAddress(w.address)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] hover:bg-sunken"
            >
              <ExternalLink className="size-4 text-muted" /> View on explorer
            </a>
            <button
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-danger hover:bg-danger-tint"
              onClick={() => {
                w.disconnect();
                setOpen(false);
              }}
            >
              <LogOut className="size-4" /> Disconnect
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function NetworkBanner() {
  const w = useWallet();
  if (!w.address || w.onQie) return null;
  return (
    <div className="border-b border-pending/20 bg-pending-tint">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-[13px] text-pending sm:px-6">
        <span>Your wallet is on another network. Uplora runs on QIE Mainnet.</span>
        <button onClick={w.switchToQie} className="font-semibold underline underline-offset-2">
          Switch to QIE
        </button>
      </div>
    </div>
  );
}
