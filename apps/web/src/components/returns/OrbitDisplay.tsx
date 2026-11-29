"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { shortAddr } from "@/lib/format";
import type { ParticipantJson } from "@/lib/queries";

/**
 * Participants in orbit around the escrow. One node per real participant (completion claim on-chain).
 * Violet nodes with a trail came back (retention claim); hollow nodes are still waiting to return.
 * Rings rotate slowly and pause on hover/focus; reduced motion keeps everything still.
 */
const C = 260; // viewBox centre
const RINGS = [96, 146, 196, 240];
const MIN_GAP = 26; // px between nodes on a ring

type Node = { p: ParticipantJson; ring: number; angle: number; x: number; y: number; i: number };

function layout(ps: ParticipantJson[]): Node[] {
  const nodes: Node[] = [];
  let idx = 0;
  for (let r = 0; r < RINGS.length && idx < ps.length; r++) {
    const cap = Math.max(4, Math.floor((2 * Math.PI * RINGS[r]) / MIN_GAP));
    const last = r === RINGS.length - 1;
    const n = last ? ps.length - idx : Math.min(cap, ps.length - idx);
    const offset = r * 0.61; // stagger rings so nodes never line up
    for (let k = 0; k < n; k++, idx++) {
      const angle = offset + (k / n) * Math.PI * 2 - Math.PI / 2;
      nodes.push({ p: ps[idx], ring: r, angle, x: C + RINGS[r] * Math.cos(angle), y: C + RINGS[r] * Math.sin(angle), i: idx });
    }
  }
  return nodes;
}

function trail(ringR: number, angle: number) {
  // a short arc behind the node, along its orbit: the "came back" path
  const a0 = angle - 0.42;
  const x0 = C + ringR * Math.cos(a0), y0 = C + ringR * Math.sin(a0);
  const x1 = C + ringR * Math.cos(angle), y1 = C + ringR * Math.sin(angle);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${ringR} ${ringR} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

function Core({ empty }: { empty?: boolean }) {
  return (
    <g>
      <circle cx={C} cy={C} r={58} className="orbit-pulse" fill="var(--color-brand)" opacity={empty ? 0.06 : 0.1} />
      <circle cx={C} cy={C} r={44} fill="var(--color-brand)" />
      <g transform={`translate(${C - 22} ${C - 22}) scale(1.375)`} fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9.5 10v7.25a6.5 6.5 0 0 0 13 0V7.5" />
        <path d="M18.75 11.25 22.5 7.5l3.75 3.75" />
      </g>
      <text x={C} y={C + 74} textAnchor="middle" className="fill-muted font-mono" fontSize={11} letterSpacing="0.14em">
        ESCROW
      </text>
    </g>
  );
}

function Rings({ count }: { count: number }) {
  return (
    <g fill="none">
      {RINGS.slice(0, Math.max(3, count)).map((r, i) => (
        <g key={r} className="orbit-ring" style={{ animationDelay: `${i * 90}ms` }}>
          <circle cx={C} cy={C} r={r} stroke="var(--color-brand)" strokeOpacity={0.08} strokeWidth={1} />
          <circle cx={C} cy={C} r={r} stroke="var(--color-faint)" strokeOpacity={0.55} strokeWidth={1.25} strokeDasharray="2 9" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}

export function OrbitDisplay({ participants, loading }: { participants: ParticipantJson[] | null | undefined; loading?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ p: ParticipantJson; x: number; y: number } | null>(null);
  const nodes = useMemo(() => layout(participants ?? []), [participants]);
  const ringsUsed = nodes.length ? Math.max(...nodes.map((n) => n.ring)) + 1 : 0;

  const showTip = (el: Element, p: ParticipantJson) => {
    const r = el.getBoundingClientRect(), box = wrap.current!.getBoundingClientRect();
    setTip({ p, x: r.left - box.left + r.width / 2, y: r.top - box.top });
  };

  if (loading) {
    return (
      <div className="relative mx-auto aspect-square w-full max-w-[460px]" aria-label="Loading participants">
        <svg viewBox="0 0 520 520" className="size-full">
          <Rings count={3} />
          <circle cx={C} cy={C} r={44} fill="var(--color-sunken)" className="animate-pulse" />
        </svg>
      </div>
    );
  }

  if (nodes.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-[460px] flex-col items-center">
        <svg viewBox="0 0 520 520" className="aspect-square w-full max-w-[360px]" aria-hidden>
          <Rings count={3} />
          {/* an open seat on the inner orbit, waiting for the first participant */}
          <g className="orbit-spin-slow">
            <circle cx={C} cy={C - RINGS[0]} r={16} fill="var(--color-lavender)" opacity={0.9} />
            <circle cx={C} cy={C - RINGS[0]} r={9} fill="var(--color-surface)" stroke="var(--color-brand)" strokeWidth={1.75} strokeDasharray="3.2 3.2" />
          </g>
          <Core empty />
        </svg>
        <div className="mt-2 flex flex-col items-center text-center">
          <p className="font-display text-[28px] leading-none">
            The first orbit is <em className="text-brand">open.</em>
          </p>
          <p className="mt-2.5 max-w-[300px] text-[13px] leading-[1.55] text-muted">No returns yet. Complete a quest and your wallet takes the first seat.</p>
          <Link prefetch={false} href="/quests" className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand hover:underline">
            Be the first <ArrowRight className="size-3.5" strokeWidth={1.5} aria-hidden />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div ref={wrap} className="orbit relative mx-auto aspect-square w-full max-w-[460px]">
      <svg viewBox="0 0 520 520" className="size-full overflow-visible" role="group" aria-label={`${nodes.length} participants`}>
        <defs>
          <linearGradient id="orbit-trail" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="520" y2="520">
            <stop offset="0" stopColor="var(--color-brand)" stopOpacity="0.15" />
            <stop offset="1" stopColor="var(--color-brand)" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        <Rings count={ringsUsed} />
        {RINGS.slice(0, ringsUsed).map((R, ri) => (
          <g key={R} className={ri % 2 ? "orbit-spin-rev" : "orbit-spin"} style={{ animationDuration: `${120 + ri * 40}s` }}>
            {nodes
              .filter((n) => n.ring === ri)
              .map((n) => {
                const back = n.p.returnedAt !== null;
                const who = n.p.qieId ? `QIE ID holder ${shortAddr(n.p.user)}` : shortAddr(n.p.user);
                const label = back ? `${who} came back to ${n.p.dApp} after ${n.p.hoursAway}h` : `${who} completed on ${n.p.dApp}, not back yet`;
                return (
                  <g
                    key={`${n.p.campaignId}:${n.p.user}`}
                    role="button"
                    tabIndex={0}
                    aria-label={label}
                    className="orbit-node cursor-default outline-none"
                    style={{ animationDelay: `${300 + n.i * 45}ms` }}
                    onMouseEnter={(e) => showTip(e.currentTarget.querySelector(".hit")!, n.p)}
                    onFocus={(e) => showTip(e.currentTarget.querySelector(".hit")!, n.p)}
                    onMouseLeave={() => setTip(null)}
                    onBlur={() => setTip(null)}
                  >
                    {back && <path d={trail(R, n.angle)} fill="none" stroke="url(#orbit-trail)" strokeWidth={4} strokeLinecap="round" />}
                    <circle className="hit" cx={n.x} cy={n.y} r={16} fill="transparent" />
                    {back ? (
                      <>
                        <circle cx={n.x} cy={n.y} r={16} fill="var(--color-brand)" opacity={0.12} />
                        <circle cx={n.x} cy={n.y} r={9} fill="var(--color-brand)" stroke="#fff" strokeWidth={2} />
                      </>
                    ) : (
                      <>
                        <circle cx={n.x} cy={n.y} r={14} fill="var(--color-lavender)" opacity={0.9} />
                        <circle cx={n.x} cy={n.y} r={7.5} fill="var(--color-surface)" stroke="var(--color-muted)" strokeWidth={2} />
                      </>
                    )}
                    <circle className="orbit-focus" cx={n.x} cy={n.y} r={19} fill="none" stroke="var(--color-brand)" strokeWidth={2} />
                  </g>
                );
              })}
          </g>
        ))}
        <Core />
      </svg>
      {tip && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-20 w-max max-w-[240px] -translate-x-1/2 -translate-y-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-left text-[12px] shadow-[var(--shadow-raised)]"
          style={{ left: tip.x, top: tip.y - 8 }}
        >
          <p className="font-mono font-medium tnum">
            {shortAddr(tip.p.user)}
            {tip.p.qieId && <span className="ml-1.5 rounded bg-lavender px-1.5 py-px font-sans text-[10.5px] font-semibold text-lavender-ink">QIE ID</span>}
          </p>
          <p className="mt-1 text-muted">{tip.p.dApp}</p>
          <p className="mt-1 font-medium">
            {tip.p.returnedAt !== null ? (
              <span className="text-brand">
                Came back after <span className="font-mono tnum">{tip.p.hoursAway}h</span>
              </span>
            ) : (
              <span className="text-muted">Completed · not back yet</span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
