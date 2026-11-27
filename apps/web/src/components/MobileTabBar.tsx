"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAV } from "./nav";

/** Bottom tab bar for the user app on phones. */
export function MobileTabBar({ prefetch }: { prefetch?: boolean }) {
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
                prefetch={prefetch}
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
