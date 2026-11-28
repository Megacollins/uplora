import Link from "next/link";
import { LINKS, escrowAddressConfig, explorerAddress } from "@uplora/shared";
import { Logo } from "./brand/Logo";

type FooterLink = { label: string; href: string; ext?: boolean };

/** Footer. Every link points to a real destination; the explorer link only appears once the escrow is deployed. */
export function SiteFooter() {
  const escrow = escrowAddressConfig();
  const cols: { title: string; links: FooterLink[] }[] = [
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
        { label: "GitHub", href: LINKS.github, ext: true },
        ...(escrow ? [{ label: "QIE Explorer: escrow", href: explorerAddress(escrow), ext: true }] : []),
      ],
    },
    {
      title: "QIE",
      links: [
        { label: "QIE Wallet", href: LINKS.qieWallet, ext: true },
        { label: "QIE ID", href: LINKS.qieId, ext: true },
        { label: "QIEDex", href: LINKS.qieDex, ext: true },
      ],
    },
    {
      title: "Community",
      links: [
        { label: "Uplora on X (@UploraApp)", href: LINKS.uploraX, ext: true },
        { label: "QIE on X", href: LINKS.qieX, ext: true },
        { label: "QIE on Telegram", href: LINKS.qieTelegram, ext: true },
      ],
    },
  ];
  const linkCls = "inline-flex min-h-11 items-center text-sm text-ink-2 hover:text-ink lg:min-h-0";
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">Verifiable, retention-based growth for dApps on QIE.</p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-md border border-line px-2.5 py-1 text-[12px] font-medium text-ink-2">
            <span className="size-1.5 rounded-full bg-success" aria-hidden /> Live on QIE Mainnet
          </p>
          {escrow && (
            <p className="mt-4 text-[12px] text-muted">
              Escrow contract
              <a
                href={explorerAddress(escrow)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 flex min-h-11 items-center font-mono text-[12px] break-all text-ink-2 hover:text-brand lg:min-h-0"
              >
                {escrow}
              </a>
            </p>
          )}
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="text-[12px] font-semibold tracking-wide text-muted uppercase">{c.title}</h2>
            <ul className="mt-2 lg:mt-3 lg:space-y-2">
              {c.links.map((l) => (
                <li key={l.label}>
                  {l.ext ? (
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className={linkCls}>
                      {l.label}
                    </a>
                  ) : (
                    <Link prefetch={false} href={l.href} className={linkCls}>
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-5 text-[12px] text-muted sm:px-6">
          © 2026 Uplora. Rewards are paid by campaign escrow on QIE Mainnet. Uplora never holds your keys.
        </p>
      </div>
    </footer>
  );
}
