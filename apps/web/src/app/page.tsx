import Link from "next/link";
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CircleDollarSign,
  Eye,
  Fingerprint,
  Gauge,
  Landmark,
  Lock,
  Repeat2,
  ScanSearch,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileTabBar } from "@/components/MobileTabBar";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { EscrowTrustLine } from "@/components/landing/EscrowTrustLine";
import { Faq } from "@/components/landing/Faq";
import { LiveStats } from "@/components/landing/LiveStats";
import { AnalyticsPreview, DappMetricVisual, HeroPreview, UserQuestVisual } from "@/components/landing/Previews";
import { LiveMetricsStrip, PartnerStrip } from "@/components/landing/RealData";
import { buttonClass } from "@/components/ui/Button";

const QIE_PARTS = [
  { icon: Wallet, name: "QIE Wallet", role: "Connect with EIP-6963, switch to QIE Mainnet in one tap." },
  { icon: Fingerprint, name: "QIE ID", role: "Gate campaigns to wallets holding a .qie name." },
  { icon: ArrowLeftRight, name: "QIEDex", role: "Swap quests verified from pair Swap events." },
  { icon: Landmark, name: "QIELend", role: "Supply quests verified from market Mint events." },
  { icon: Gauge, name: "QIE Oracle", role: "Minimum values priced in USD on-chain." },
  { icon: CircleDollarSign, name: "QUSDC", role: "Budgets, fees and rewards settle in QUSDC." },
];

const VERIFY_STEPS = ["Your tx", "Indexed", "Priced & checked", "Signed claim"];

export default function Landing() {
  return (
    <>
      <LandingHeader />
      <main id="main" className="overflow-x-clip pb-20 md:pb-0">
        {/* hero */}
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 md:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-medium text-ink-2">
              <span className="size-1.5 rounded-full bg-brand" aria-hidden /> Growth infrastructure for QIE
            </p>
            <h1 className="mt-6 font-display text-[52px] leading-[0.98] tracking-[-0.02em] text-balance text-ink sm:text-display">
              Turn{" "}
              <span className="whitespace-nowrap">
                on<span className="-mr-[0.03em] -ml-[0.05em]">-</span>chain
              </span>{" "}
              activity into <em className="text-brand">real users.</em>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-ink-2">
              Launch verifiable quests, reward meaningful product usage, and measure the users who come back. Built for the QIE ecosystem.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link prefetch={false} href="/quests" className={buttonClass("primary", "lg")}>
                Explore quests <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link prefetch={false} href="/dashboard/new" className={buttonClass("secondary", "lg")}>
                Launch a campaign
              </Link>
            </div>
            <EscrowTrustLine />
          </div>
          <LiveStats />
          <PartnerStrip />
          <div className="mx-auto mt-16 max-w-4xl">
            <HeroPreview />
          </div>
        </section>

        {/* QIE integration */}
        <section className="mx-auto mt-[88px] max-w-6xl px-4 sm:px-6">
          <SectionHead eyebrow="Built on QIE" title="Six QIE components, one growth loop." body="Built with six QIE components." />
          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {QIE_PARTS.map((p) => (
              <div key={p.name} className="bg-surface p-6">
                <p.icon className="size-5 text-brand" strokeWidth={1.75} aria-hidden />
                <p className="mt-4 text-[15px] font-semibold">{p.name}</p>
                <p className="mt-1 text-sm text-muted">{p.role}</p>
              </div>
            ))}
          </div>
        </section>

        {/* how it works */}
        <section id="how" className="mx-auto mt-[88px] max-w-6xl scroll-mt-24 px-4 sm:px-6">
          <SectionHead eyebrow="How it works" title="Two sides, three steps each." />
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <Steps
              who="For users"
              steps={[
                ["Pick a quest", "Browse campaigns from QIE dApps. Each shows the action, the reward split and who's eligible."],
                ["Use the dApp", "Open the verified partner link and do the action. Uplora detects it on-chain, no forms."],
                ["Claim, then return", "Claim the first share right away. Come back after the retention window for the larger share."],
              ]}
            />
            <Steps
              who="For dApps"
              accent
              steps={[
                ["Choose an action", "Swap, supply, or any event from your contract. Set a minimum value and eligibility."],
                ["Fund in QUSDC", "Budget goes into escrow. A plain-language summary shows exactly what users get."],
                ["Measure retention", "Track completions, returns and cost per retained user. Refund what you don't use."],
              ]}
            />
          </div>
        </section>

        {/* benefits: side by side on desktop, stacked on mobile, each with a small product visual */}
        <section id="dapps" className="mx-auto mt-[88px] max-w-6xl scroll-mt-24 px-4 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-10">
            <div className="flex flex-col">
              <SectionHead align="left" eyebrow="For users" title="Get paid for using things you'd use anyway." />
              <Benefits
                items={[
                  [BadgeCheck, "Verified partner links", "Every quest shows whether its link belongs to the dApp, so you don't follow fakes."],
                  [Eye, "Always know where you stand", "Seven clear states, from eligible to completed, with countdowns and explorer links."],
                  [Lock, "Rewards held in escrow", "Your return reward is reserved the moment you complete. It can't be spent on someone else."],
                ]}
              />
              <div className="mt-auto">
                <UserQuestVisual />
              </div>
            </div>
            <div className="flex flex-col">
              <SectionHead align="left" eyebrow="For dApps" title="Pay for users who stay, not clicks." />
              <Benefits
                items={[
                  [Repeat2, "Retention-weighted payouts", "Most of each reward is paid only when the user comes back and uses your product again."],
                  [ShieldCheck, "Sybil friction built in", "Require a QIE ID and wallet history. Farmers have to do real actions twice."],
                  [BarChart3, "One number that matters", "Cost per retained user, from on-chain events, exportable as CSV."],
                ]}
              />
              <div className="mt-auto">
                <DappMetricVisual />
              </div>
            </div>
          </div>
        </section>

        {/* verification + retention */}
        <section className="mx-auto mt-20 max-w-6xl px-4 sm:px-6">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="card p-7 sm:p-9">
              <ScanSearch className="size-6 text-brand" strokeWidth={1.75} aria-hidden />
              <h3 className="mt-5 font-display text-[32px] leading-tight">Verification reads the chain. Nothing else.</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
                The verifier scans QIE Mainnet logs for your wallet, matches them to the campaign&apos;s rules, prices them with QIE Oracle and waits for
                confirmations. Then it signs an EIP-712 claim bound to the chain, the contract, your wallet and the stage. The escrow pays each stage once.
              </p>
              <ol className="mt-6 flex flex-col items-stretch gap-1 text-[13px] sm:flex-row sm:items-center">
                {VERIFY_STEPS.map((s, i) => (
                  <li key={s} className="contents">
                    {i > 0 && (
                      <span className="flex shrink-0 justify-center text-faint" aria-hidden>
                        <ArrowDown className="size-4 sm:hidden" />
                        <ArrowRight className="hidden size-4 sm:block" />
                      </span>
                    )}
                    <span className="flex-1 rounded-lg border border-line bg-sunken/60 px-3 py-2.5">
                      <span className="font-mono text-[11px] text-muted">0{i + 1}</span>
                      <span className="block font-medium">{s}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="card p-7 sm:p-9">
              <Repeat2 className="size-6 text-brand" strokeWidth={1.75} aria-hidden />
              <h3 className="mt-5 font-display text-[32px] leading-tight">30% for showing up. 70% for coming back.</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
                The default split pays a small share on completion and holds the rest until you repeat the action after the retention window. dApps can tune the
                split and the window per campaign.
              </p>
              <div className="mt-6">
                <div className="flex h-3 gap-[2px] overflow-hidden rounded-full">
                  <div className="w-[30%] bg-brand" />
                  <div className="w-[70%] bg-lavender-2" />
                </div>
                <div className="mt-2 flex justify-between text-[13px]">
                  <span className="font-medium">Day 0 · completion</span>
                  <span className="text-muted">Day 7+ · retention</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* analytics */}
        <section className="mx-auto mt-[88px] max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.2fr]">
            <SectionHead
              align="left"
              eyebrow="Campaign analytics"
              title="Know what each returning user cost you."
              body="Allocated, spent, reserved and refundable funds are always separate. Every metric comes from escrow events on QIE Mainnet."
            />
            <div>
              <LiveMetricsStrip />
              <AnalyticsPreview />
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto mt-[88px] max-w-3xl px-4 sm:px-6" aria-labelledby="faq-title">
          <div className="text-center">
            <p className="text-[13px] font-medium text-brand">FAQ</p>
            <h2 id="faq-title" className="mt-2 font-display text-[38px] leading-[1.04] tracking-[-0.01em] sm:text-[48px]">
              Questions, answered.
            </h2>
          </div>
          <div className="mt-10">
            <Faq />
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto mt-20 mb-20 max-w-6xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-[24px] bg-ink px-6 py-14 text-center sm:px-12">
            <h2 className="font-display text-[40px] leading-[1.02] text-balance text-white sm:text-[56px]">
              Grow on QIE with users <em className="text-lavender-2">who stay.</em>
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-[15px] text-white/75">Set up a campaign in minutes, or start earning with a quest today.</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link prefetch={false} href="/dashboard/new" className={buttonClass("secondary", "lg", "border-transparent hover:border-transparent hover:bg-lavender")}>
                Launch a campaign
              </Link>
              <Link prefetch={false} href="/quests" className={buttonClass("secondary", "lg", "border-white/20 bg-transparent text-white hover:bg-white/10 hover:border-white/40")}>
                Explore quests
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

function SectionHead({ eyebrow, title, body, align = "center" }: { eyebrow: string; title: string; body?: string; align?: "center" | "left" }) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : ""}>
      <p className="text-[13px] font-medium text-brand">{eyebrow}</p>
      <h2 className="mt-2 font-display text-[38px] leading-[1.04] tracking-[-0.01em] text-balance sm:text-[48px]">{title}</h2>
      {body && <p className="mt-4 text-[15px] leading-relaxed text-muted">{body}</p>}
    </div>
  );
}

function Steps({ who, steps, accent }: { who: string; steps: [string, string][]; accent?: boolean }) {
  return (
    <div className={`card p-6 sm:p-8 ${accent ? "border-brand/25 bg-lavender/40" : ""}`}>
      <p className="text-sm font-semibold">{who}</p>
      <ol className="mt-6 space-y-6">
        {steps.map(([t, d], i) => (
          <li key={t} className="flex gap-4">
            <span className={`grid size-8 shrink-0 place-items-center rounded-lg font-mono text-[13px] font-medium ${accent ? "bg-brand text-white" : "bg-ink text-white"}`}>{i + 1}</span>
            <span>
              <span className="block text-[15px] font-medium">{t}</span>
              <span className="mt-0.5 block text-sm text-muted">{d}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Benefits({ items }: { items: [typeof Eye, string, string][] }) {
  return (
    <ul className="mt-8 space-y-5">
      {items.map(([Icon, t, d]) => (
        <li key={t} className="flex gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lavender text-brand">
            <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
          </span>
          <span>
            <span className="block text-[15px] font-medium">{t}</span>
            <span className="mt-0.5 block text-sm text-muted">{d}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
