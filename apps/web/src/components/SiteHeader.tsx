"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Compass, LayoutDashboard, Trophy, UserRound } from "lucide-react";
import { Logo } from "./brand/Logo";
import { NetworkBanner, WalletButton } from "./WalletButton";
import { buttonClass } from "./ui/Button";
import { LINKS } from "@uplora/shared";

const APP_NAV = [
  { href: "/quests", label: "Quests", icon: Compass },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/me", label: "My rewards", icon: UserRound },
  { href: "/dashboard", label: "For dApps", icon: LayoutDashboard },
];

/** Header used across the product. On the landing page it shows marketing anchors instead of app tabs. */
export function SiteHeader({ variant = "app" }: { variant?: "app" | "marketing" }) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const links =
    variant === "marketing"
      ? [
          { href: "#how", label: "How it works" },
          { href: "#dapps", label: "For dApps" },
          { href: "/quests", label: "Quests" },
          { href: "/docs", label: "Docs" },
        ]
      : APP_NAV.map(({ href, label }) => ({ href, label }));

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-200 ${
        scrolled ? "border-b border-line bg-canvas/80 backdrop-blur-md" : "border-b border-transparent bg-canvas"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" aria-label="Uplora home" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((l) => {
            const active = !l.href.startsWith("#") && path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors ${
                  active ? "bg-lavender text-lavender-ink" : "text-ink-2 hover:bg-sunken hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {variant === "marketing" ? (
            <>
              {/* landing page: no wallet connection here, that lives inside the app */}
              <a href={LINKS.qieWallet} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "md", "px-3 sm:px-4")}>
                Get QIE Wallet
              </a>
              <Link href="/quests" className={buttonClass("primary", "md", "px-3 sm:px-4")}>
                Open app
              </Link>
            </>
          ) : (
            <WalletButton />
          )}
        </div>
      </div>
      {variant === "app" && <NetworkBanner />}
    </header>
  );
}

/** Bottom tab bar for the user app on phones. */
export function MobileTabBar() {
  const path = usePathname();
  return (
    <nav
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-4">
        {APP_NAV.map(({ href, label, icon: Icon }) => {
          const active = path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-brand" : "text-muted"}`}
              >
                <Icon className="size-5" strokeWidth={active ? 2.1 : 1.75} aria-hidden />
                {label === "My rewards" ? "Rewards" : label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
