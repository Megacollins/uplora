import Link from "next/link";
import { explorerAddress } from "@uplora/shared";
import { Logo } from "./brand/Logo";

const GITHUB = process.env.NEXT_PUBLIC_GITHUB_URL ?? "https://github.com/";
const ESCROW = process.env.NEXT_PUBLIC_ESCROW_ADDRESS;

export function SiteFooter() {
  const cols: { title: string; links: { label: string; href: string; ext?: boolean }[] }[] = [
    {
      title: "Product",
      links: [
        { label: "Explore quests", href: "/quests" },
        { label: "Leaderboard", href: "/leaderboard" },
        { label: "Launch a campaign", href: "/dashboard/new" },
        { label: "dApp dashboard", href: "/dashboard" },
      ],
    },
    {
      title: "Developers",
      links: [
        { label: "Docs", href: "/docs" },
        { label: "GitHub", href: GITHUB, ext: true },
        ...(ESCROW ? [{ label: "Escrow contract", href: explorerAddress(ESCROW), ext: true }] : []),
      ],
    },
    {
      title: "QIE",
      links: [
        { label: "QIE Wallet", href: "https://www.qiewallet.me/", ext: true },
        { label: "QIE ID", href: "https://id.qie.digital/", ext: true },
        { label: "QIEDex", href: "https://www.dex.qie.digital/", ext: true },
        { label: "QIE Explorer", href: "https://mainnet.qie.digital/", ext: true },
      ],
    },
    {
      title: "Community",
      links: [
        { label: "X", href: "https://x.com/qieblockchain", ext: true },
        { label: "Telegram", href: "https://t.me/HovRonQiblockchain", ext: true },
      ],
    },
  ];
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">Verifiable, retention-based growth for dApps on QIE.</p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-md border border-line px-2.5 py-1 text-[12px] font-medium text-ink-2">
            <span className="size-1.5 rounded-full bg-brand" aria-hidden /> Built on QIE Mainnet
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="text-[12px] font-semibold tracking-wide text-faint uppercase">{c.title}</h3>
            <ul className="mt-3 space-y-2">
              {c.links.map((l) => (
                <li key={l.label}>
                  {l.ext ? (
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className="text-sm text-ink-2 hover:text-ink">
                      {l.label}
                    </a>
                  ) : (
                    <Link href={l.href} className="text-sm text-ink-2 hover:text-ink">
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-5 text-[12px] text-faint sm:px-6">
          © 2026 Uplora. Rewards are paid by campaign escrow on QIE Mainnet. Uplora never holds your keys.
        </p>
      </div>
    </footer>
  );
}
