"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DEPLOYMENT } from "@uplora/shared";
import { explorerAddress, fmtToken, fromUnits } from "@/lib/format";
import { ReturnArcs } from "../returns/ReturnArcs";
import { ReturnFeed } from "../returns/ReturnFeed";
import { useReturnsLite, useStatsLiteState } from "./useStatsLite";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts up from 0 once, when scrolled into view. Instant with reduced motion. */
function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (value === 0) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (reduced()) {
        setShown(value);
        return;
      }
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / 600);
        setShown(value * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);
  return (
    <span ref={ref}>
      {shown.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
    </span>
  );
}

/** Hero visual: one arc per real participant. Faint violet glow behind it (the page's only gradient). */
export function HeroArcs() {
  const { data, loaded } = useReturnsLite();
  return (
    <div className="relative">
      <div
        className="pointer-events-none absolute -inset-x-10 -inset-y-16 -z-10"
        style={{ background: "radial-gradient(50% 50% at 50% 50%, rgb(74 47 191 / 0.10), rgb(74 47 191 / 0) 100%)" }}
        aria-hidden
      />
      <div className="card px-5 py-8 sm:px-10">
        <div className="mb-6 flex items-center justify-between text-[12px]">
          <span className="font-medium text-ink-2">Participants on QIE Mainnet</span>
          {data?.deployed && typeof data.total === "number" && (
            <span className="font-mono text-muted tnum">
              {data.total} {data.total === 1 ? "user" : "users"}
            </span>
          )}
        </div>
        <ReturnArcs participants={data?.participants} loading={!loaded} />
      </div>
    </div>
  );
}

/** Active campaigns, QUSDC in escrow, users returned, cost per retained user. "—" when a value is unavailable. */
export function StatsRow() {
  const { data: d, loaded } = useStatsLiteState();
  const ok = !!d?.deployed;
  const escrow = DEPLOYMENT.escrow;
  const items: { k: string; v: React.ReactNode; href?: string }[] = [
    { k: "Active campaigns", v: ok && d.activeCampaigns != null ? <CountUp value={d.activeCampaigns} /> : "—" },
    {
      k: "QUSDC in escrow",
      v: ok && d.escrowBalance != null ? <CountUp value={fromUnits(d.escrowBalance)} decimals={2} /> : "—",
      href: escrow ? explorerAddress(escrow) : undefined,
    },
    { k: "Users returned", v: ok && d.retained != null ? <CountUp value={d.retained} /> : "—" },
    { k: "Cost per retained user", v: ok && d.costPerRetainedUser ? `${fmtToken(d.costPerRetainedUser)} QUSDC` : "—" },
  ];
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-line [gap:1px] md:grid-cols-4" aria-busy={!loaded}>
      {items.map((it) => (
        <div key={it.k} className="bg-surface px-5 py-5">
          <dt className="text-[12px] text-muted">{it.k}</dt>
          <dd className="mt-1.5 font-mono text-[24px] leading-none font-medium tnum">
            {!loaded ? (
              <span className="skeleton inline-block h-6 w-16 align-middle" />
            ) : it.href && it.v !== "—" ? (
              <a href={it.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-brand">
                {it.v} <ExternalLink className="size-3.5 text-faint" strokeWidth={1.5} aria-label="View escrow on the QIE explorer" />
              </a>
            ) : (
              it.v
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function FeedTicker() {
  const { data } = useReturnsLite();
  return <ReturnFeed feed={data?.feed} />;
}

/** dApp card mini dashboard, from real platform totals. */
export function DappMiniDashboard() {
  const { data: d, loaded } = useStatsLiteState();
  const ok = !!d?.deployed;
  const rate = ok && d.completions ? `${Math.round(((d.retained ?? 0) / d.completions) * 100)}%` : "—";
  const items: [string, string][] = [
    ["Retention rate", rate],
    ["Participants", ok && d.users != null ? String(d.users) : "—"],
    ["Cost per retained user", ok && d.costPerRetainedUser ? `${fmtToken(d.costPerRetainedUser)} QUSDC` : "—"],
  ];
  return (
    <div className="rounded-xl border border-white/12 bg-white/[0.04] p-4">
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-white/60">
        <span className="size-1.5 rounded-full bg-[#5fd39a]" aria-hidden /> Live on QIE Mainnet, all campaigns
      </p>
      <dl className="mt-3 grid grid-cols-3 gap-3">
        {items.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[11px] leading-tight text-white/60">{k}</dt>
            <dd className="mt-1 font-mono text-[17px] font-medium text-white tnum">{loaded ? v : "…"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Adds .is-in to every .reveal element as it scrolls into view (once). */
export function RevealObserver() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal");
    if (reduced()) {
      els.forEach((e) => e.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  return null;
}
