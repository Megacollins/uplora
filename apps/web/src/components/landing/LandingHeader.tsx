"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LINKS } from "@uplora/shared";
import { Logo } from "../brand/Logo";
import { buttonClass } from "../ui/Button";

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "#dapps", label: "For dApps" },
  { href: "/quests", label: "Quests" },
  { href: "/docs", label: "Docs" },
];

/**
 * Landing-page header. Deliberately free of wallet code: connecting happens inside the app,
 * and keeping wallet/query libraries off this page keeps it fast.
 */
export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,border-color] duration-200 ${
        scrolled ? "border-b border-line bg-canvas/80 backdrop-blur-md" : "border-b border-transparent bg-canvas"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link prefetch={false} href="/" aria-label="Uplora home" className="inline-flex min-h-11 shrink-0 items-center">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((l) => (
            <Link
              prefetch={false}
              key={l.href}
              href={l.href}
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-[13.5px] font-medium text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <a href={LINKS.qieWallet} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "md", "px-3 sm:px-4")}>
            Get QIE Wallet
          </a>
          <Link prefetch={false} href="/quests" className={buttonClass("primary", "md", "px-3 sm:px-4")}>
            Open app
          </Link>
        </div>
      </div>
    </header>
  );
}
