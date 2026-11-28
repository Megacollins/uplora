import Link from "next/link";
import { ArrowLeftRight, ArrowRight, CircleDollarSign, Compass, Fingerprint, Gauge, Landmark, Repeat2, ScanSearch, Wallet, Zap } from "lucide-react";
import { ADDRESSES, LINKS, explorerAddress } from "@uplora/shared";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileTabBar } from "@/components/MobileTabBar";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { EscrowTrustLine } from "@/components/landing/EscrowTrustLine";
import { Faq } from "@/components/landing/Faq";
import { DappMiniDashboard, FeedTicker, HeroArcs, RevealObserver, StatsRow } from "@/components/landing/LiveData";
import { HeroPreview } from "@/components/landing/Previews";
import { buttonClass } from "@/components/ui/Button";

/** Only integrations Uplora actually uses, each with a real link. */
const QIE_PARTS = [
  { icon: Wallet, name: "QIE Wallet", role: "Connect through EIP-6963 and switch to QIE Mainnet in one tap.", href: LINKS.qieWallet, link: "qiewallet.me" },
  { icon: CircleDollarSign, name: "QUSDC", role: "Campaign budgets, fees and every reward settle in QUSDC.", href: explorerAddress(ADDRESSES.QUSDC), link: "Token contract" },
  { icon: ArrowLeftRight, name: "QIEDex", role: "Swap quests are verified from the pairs' Swap events.", href: explorerAddress(ADDRESSES.QIEDEX_ROUTER), link: "Router contract" },
  { icon: Gauge, name: "QIE Oracle", role: "Minimum action values are priced in USD from the QIE/USD feed.", href: explorerAddress(ADDRESSES.ORACLE.QIE_USD), link: "QIE/USD feed" },
  { icon: Landmark, name: "QIELend", role: "Supply quests are verified from the markets' Mint events.", href: explorerAddress(ADDRESSES.QIELEND_COMPTROLLER), link: "Comptroller" },
  { icon: Fingerprint, name: "QIE ID", role: "Campaigns can require a .qie name to keep fresh farm wallets out.", href: explorerAddress(ADDRESSES.QIE_ID_REGISTRY), link: "Registry contract" },
];

const HOW = [
  { icon: Compass, t: "Discover", d: "Pick a quest from a QIE dApp. It shows the action, the reward split and who can join." },
  { icon: Zap, t: "Complete", d: "Do a real on-chain action on the dApp, like a swap on QIEDex. No forms, no social tasks." },
  { icon: ScanSearch, t: "Verify", d: "Uplora reads QIE Mainnet, prices the action with QIE Oracle and you claim the first 30%." },
  { icon: Repeat2, t: "Come back", d: "Return after the retention window and do it again. That unlocks the other 70%.", accent: true },
];

export default function Landing() {
  return (
    <>
      <LandingHeader />
      <RevealObserver />
      <main id="main" className="overflow-x-clip pb-20 md:pb-0">
        {/* hero */}
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 md:pt-24">
          <div className="mx-auto max-w-4xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-medium text-ink-2">
              <span className="size-1.5 rounded-full bg-success" aria-hidden /> Live on QIE mainnet
            </p>
            <h1 className="mt-6 font-display text-[40px] leading-[1.02] tracking-[-0.02em] text-balance text-ink min-[400px]:text-[44px] sm:text-[64px] lg:text-display">
              Turn{" "}
              <span className="whitespace-nowrap">
                on<span className="-mr-[0.03em] -ml-[0.05em]">-</span>chain
              </span>{" "}
              activity into <em className="text-brand">real users.</em>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-[16px] leading-[1.6] text-ink-2 sm:text-[17px]">
              Quests that pay for users who come back, not clicks. Earn 30% for a verified on-chain action, and 70% when you return.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link prefetch={false} href="/quests" className={buttonClass("primary", "lg", "active:scale-[0.98]")}>
                Explore quests <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
              </Link>
              <Link prefetch={false} href="/dashboard/new" className={buttonClass("secondary", "lg", "active:scale-[0.98]")}>
                Launch a campaign
              </Link>
            </div>
            <EscrowTrustLine />
          </div>
          <div className="mx-auto mt-14 max-w-[880px]">
            <HeroArcs />
          </div>
        </section>

        {/* live stats + return feed */}
        <section className="reveal mx-auto mt-24 max-w-6xl px-4 sm:px-6" aria-label="Live on QIE Mainnet">
          <StatsRow />
          <div className="mt-4">
            <FeedTicker />
          </div>
        </section>

        {/* example quest */}
        <section className="reveal mx-auto mt-24 max-w-6xl px-4 sm:px-6 md:mt-28" aria-labelledby="example-title">
          <SectionHead id="example-title" eyebrow="What a quest looks like" title={<>Show up once. <em className="text-brand">Come back</em> for the rest.</>} />
          <div className="mx-auto mt-12 max-w-[880px]">
            <HeroPreview />
          </div>
        </section>

        {/* how it works */}
        <section id="how" className="reveal mx-auto mt-24 max-w-6xl scroll-mt-24 px-4 sm:px-6 md:mt-28">
          <SectionHead eyebrow="How it works" title={<>Four steps, all <em className="text-brand">on-chain.</em></>} />
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW.map((s, i) => (
              <li key={s.t} className={`card lift p-6 ${s.accent ? "border-brand/30" : ""}`}>
                <div className="flex items-center justify-between">
                  <s.icon className="size-5 text-brand" strokeWidth={1.5} aria-hidden />
                  <span className="font-mono text-[12px] text-faint tnum">0{i + 1}</span>
                </div>
                <p className="mt-5 text-[16px] font-semibold">{s.t}</p>
                <p className="mt-1.5 text-[15px] leading-[1.6] text-muted">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* users / dApps */}
        <section id="dapps" className="reveal mx-auto mt-24 max-w-6xl scroll-mt-24 px-4 sm:px-6 md:mt-28">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card flex flex-col p-7 sm:p-9">
              <p className="text-[13px] font-medium text-brand">For users</p>
              <h2 className="mt-2 font-display text-[34px] leading-[1.05] text-balance sm:text-[40px]">
                Earn for using QIE. <em className="text-brand">Earn more</em> for coming back.
              </h2>
              <Bullets
                items={[
                  "Rewards come from an on-chain escrow, and your 70% is reserved the moment you complete.",
                  "Verified partner links, so you never follow a fake dApp.",
                  "A live countdown shows exactly when your return reward unlocks.",
                ]}
              />
              <div className="mt-auto pt-8">
                <Link prefetch={false} href="/quests" className={buttonClass("primary", "lg", "w-full sm:w-auto active:scale-[0.98]")}>
                  Explore quests <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
                </Link>
              </div>
            </div>
            <div className="flex flex-col rounded-[var(--radius-card)] bg-ink p-7 text-white sm:p-9">
              <p className="text-[13px] font-medium text-lavender-2">For dApps</p>
              <h2 className="mt-2 font-display text-[34px] leading-[1.05] text-balance sm:text-[40px]">
                Pay for users <em className="text-lavender-2">who stay.</em>
              </h2>
              <Bullets
                dark
                items={[
                  "Most of each reward is paid only when the user comes back and uses your product again.",
                  "Require a QIE ID and wallet history, so farmers have to do real actions twice.",
                  "Track cost per retained user from escrow events, and refund what you don't use.",
                ]}
              />
              <div className="mt-8">
                <DappMiniDashboard />
              </div>
              <div className="mt-auto pt-8">
                <Link
                  prefetch={false}
                  href="/dashboard/new"
                  className={buttonClass("secondary", "lg", "w-full border-transparent hover:border-transparent hover:bg-lavender sm:w-auto active:scale-[0.98]")}
                >
                  Launch a campaign
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* built on QIE */}
        <section className="reveal mx-auto mt-24 max-w-6xl px-4 sm:px-6 md:mt-28">
          <SectionHead eyebrow="Built on QIE" title={<>Six QIE components, <em className="text-brand">one loop.</em></>} />
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {QIE_PARTS.map((p) => (
              <li key={p.name} className="card lift flex flex-col p-6">
                <p.icon className="size-5 text-brand" strokeWidth={1.5} aria-hidden />
                <p className="mt-4 text-[16px] font-semibold">{p.name}</p>
                <p className="mt-1 text-[15px] leading-[1.6] text-muted">{p.role}</p>
                <a href={p.href} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-1 self-start text-[13px] font-medium text-brand hover:underline">
                  {p.link} <ArrowRight className="size-3.5 -rotate-45" strokeWidth={1.5} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* FAQ */}
        <section className="reveal mx-auto mt-24 max-w-3xl px-4 sm:px-6 md:mt-28" aria-labelledby="faq-title">
          <SectionHead id="faq-title" eyebrow="FAQ" title={<>Questions, <em className="text-brand">answered.</em></>} />
          <div className="mt-10">
            <Faq />
          </div>
        </section>

        {/* closing CTA */}
        <section className="reveal mx-auto mt-24 mb-24 max-w-6xl px-4 sm:px-6 md:mt-28">
          <div className="rounded-[24px] bg-ink px-6 py-16 text-center sm:px-12">
            <h2 className="font-display text-[40px] leading-[1.02] text-balance text-white sm:text-[56px]">
              Ready to grow on <em className="text-lavender-2">QIE?</em>
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-[16px] leading-[1.6] text-white/75">Fund a campaign in QUSDC and pay mostly for users who come back.</p>
            <div className="mt-8 flex justify-center">
              <Link
                prefetch={false}
                href="/dashboard/new"
                className={buttonClass("secondary", "lg", "border-transparent hover:border-transparent hover:bg-lavender active:scale-[0.98]")}
              >
                Launch a campaign
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
      <MobileTabBar prefetch={false} />
    </>
  );
}

function SectionHead({ eyebrow, title, id }: { eyebrow: string; title: React.ReactNode; id?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-[13px] font-medium text-muted">{eyebrow}</p>
      <h2 id={id} className="mt-2 font-display text-[38px] leading-[1.04] text-balance sm:text-[52px]">
        {title}
      </h2>
    </div>
  );
}

function Bullets({ items, dark }: { items: string[]; dark?: boolean }) {
  return (
    <ul className="mt-6 space-y-3">
      {items.map((t) => (
        <li key={t} className={`flex gap-3 text-[15px] leading-[1.6] ${dark ? "text-white/80" : "text-ink-2"}`}>
          <span className={`mt-[9px] size-1.5 shrink-0 rounded-full ${dark ? "bg-lavender-2" : "bg-brand"}`} aria-hidden />
          {t}
        </li>
      ))}
    </ul>
  );
}
