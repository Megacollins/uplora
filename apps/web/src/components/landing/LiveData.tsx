"use client";

import { ArrowUpRight, Layers, Lock, Repeat2, Target } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DEPLOYMENT } from "@uplora/shared";
import { explorerAddress, fmtToken, fromUnits } from "@/lib/format";
import { OrbitDisplay } from "../returns/OrbitDisplay";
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

/** Hero visual: participants in orbit around the escrow, with a legend column. Same /api/returns data as before. */
export function HeroArcs() {
  const { data, loaded } = useReturnsLite();
  const ps = data?.participants ?? [];
  const total = data?.deployed && typeof data.total === "number" ? data.total : null;
  const returned = ps.filter((p) => p.returnedAt !== null).length;
  const waiting = ps.length - returned;
  const pct = ps.length ? Math.round((returned / ps.length) * 100) : 0;
  const legend: { k: string; v: number | null; kind?: "brand" | "wait" }[] = [
    { k: "Participants", v: total },
    { k: "Returned", v: loaded ? returned : null, kind: "brand" },
    { k: "Waiting", v: loaded ? waiting : null, kind: "wait" },
  ];
  return (
    <div className="relative">
      <div
        className="pointer-events-none absolute -inset-x-10 -inset-y-16 -z-10"
        style={{ background: "radial-gradient(50% 50% at 50% 50%, rgb(74 47 191 / 0.10), rgb(74 47 191 / 0) 100%)" }}
        aria-hidden
      />
      <div className="card overflow-hidden">
        <div className="grid items-stretch lg:grid-cols-[1.12fr_1fr]">
          <div className="flex items-center justify-center border-b border-line bg-[radial-gradient(circle_at_50%_50%,var(--color-lavender)_0%,transparent_62%)] px-4 py-8 sm:px-10 lg:border-r lg:border-b-0 lg:py-10">
            <OrbitDisplay participants={data?.participants} loading={!loaded} />
          </div>
          <div className="flex flex-col justify-center px-6 py-8 text-left sm:px-10 lg:py-10">
            <p className="inline-flex items-center gap-2 text-[12px] font-medium text-ink-2">
              <span className="relative flex size-2" aria-hidden>
                <span className="absolute inset-0 animate-ping rounded-full bg-success/50 [animation-duration:2.4s]" />
                <span className="relative size-2 rounded-full bg-success" />
              </span>
              Participants on QIE Mainnet
            </p>
            <h3 className="mt-4 font-display text-[32px] leading-[1.06] text-balance sm:text-[38px]">
              Every point is a real wallet. <em className="text-brand">Violet ones came back.</em>
            </h3>

            <dl className="mt-7 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
              {legend.map((it) => (
                <div key={it.k} className="bg-surface px-4 py-3.5">
                  <dt className="flex items-center gap-1.5 text-[12px] text-muted">
                    {it.kind === "brand" && <span className="size-2 rounded-full bg-brand" aria-hidden />}
                    {it.kind === "wait" && <span className="size-2 rounded-full border-[1.5px] border-faint" aria-hidden />}
                    {it.k}
                  </dt>
                  <dd className="mt-1.5 font-mono text-[22px] leading-none font-medium tnum">
                    {!loaded ? <span className="skeleton inline-block h-5 w-8 align-middle" /> : it.v == null ? <span className="text-line-strong">—</span> : it.v}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-5">
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="text-muted">Return rate</span>
                <span className="font-mono font-medium tnum">{loaded && ps.length ? `${pct}%` : "—"}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken">
                <div className="h-full rounded-full bg-brand transition-[width] duration-700 ease-[var(--ease-out)]" style={{ width: `${loaded ? pct : 0}%` }} />
              </div>
            </div>

            <p className="mt-6 text-[12px] leading-[1.6] text-muted">
              Read live from UploraEscrow claim events. Hover or tab to a point to see the wallet, the dApp and how long it took to come back.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Active campaigns, QUSDC in escrow, users returned, cost per retained user. "—" when a value is unavailable. */
export function StatsRow() {
  const { data: d, loaded } = useStatsLiteState();
  const ok = !!d?.deployed;
  const escrow = DEPLOYMENT.escrow;
  const items: { k: string; icon: typeof Layers; v: React.ReactNode; unit?: string; note: string; empty: string; href?: string; accent?: boolean }[] = [
    { k: "Active campaigns", icon: Layers, v: ok && d.activeCampaigns != null ? <CountUp value={d.activeCampaigns} /> : null, note: "Funded and accepting users", empty: "Waiting for chain data" },
    {
      k: "QUSDC in escrow",
      icon: Lock,
      v: ok && d.escrowBalance != null ? <CountUp value={fromUnits(d.escrowBalance)} decimals={2} /> : null,
      unit: "QUSDC",
      note: "Held by the verified contract",
      empty: "Waiting for chain data",
      href: escrow ? explorerAddress(escrow) : undefined,
    },
    { k: "Users returned", icon: Repeat2, v: ok && d.retained != null ? <CountUp value={d.retained} /> : null, note: "Came back and claimed the 70%", empty: "Waiting for chain data", accent: true },
    {
      k: "Cost per retained user",
      icon: Target,
      v: ok && d.costPerRetainedUser ? fmtToken(d.costPerRetainedUser) : null,
      unit: "QUSDC",
      note: "Spend ÷ users who came back",
      empty: "Appears after the first return",
    },
  ];
  return (
    <dl className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4 lg:gap-4" aria-busy={!loaded}>
      {items.map((it) => {
        const Icon = it.icon;
        const live = it.v != null;
        const inner = (
          <>
            <div className="flex items-center justify-between">
              <span className={`grid size-9 place-items-center rounded-[10px] ${it.accent ? "bg-brand text-white" : "bg-lavender text-brand"}`}>
                <Icon className="size-[18px]" strokeWidth={1.5} aria-hidden />
              </span>
              {it.href && live && <ArrowUpRight className="size-4 text-faint transition-colors group-hover:text-brand" strokeWidth={1.5} aria-label="View on the QIE explorer" />}
            </div>
            <dt className="mt-5 text-[13px] font-medium text-ink-2">{it.k}</dt>
            <dd className="mt-1.5 min-h-9">
              {!loaded ? (
                <span className="skeleton inline-block h-9 w-24 align-middle" />
              ) : live ? (
                <span className="flex items-baseline gap-1.5">
                  <span className="font-mono text-[34px] leading-none font-medium tracking-[-0.02em] tnum">{it.v}</span>
                  {it.unit && <span className="font-mono text-[12px] text-muted">{it.unit}</span>}
                </span>
              ) : (
                <span className="font-mono text-[34px] leading-none text-line-strong" aria-label="Not available yet">
                  —
                </span>
              )}
            </dd>
            <p className="mt-4 border-t border-line pt-3 text-[12px] leading-[1.5] text-muted">{loaded && !live ? it.empty : it.note}</p>
          </>
        );
        return it.href && live ? (
          <a key={it.k} href={it.href} target="_blank" rel="noopener noreferrer" className="card lift group block p-5 hover:border-line-strong">
            {inner}
          </a>
        ) : (
          <div key={it.k} className={`card lift p-5 ${it.accent ? "border-brand/25" : ""}`}>
            {inner}
          </div>
        );
      })}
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
