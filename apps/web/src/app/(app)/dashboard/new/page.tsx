"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowLeftRight, Check, Code2, Landmark, ShieldCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { decodeEventLog, isAddress, keccak256, parseAbiItem, parseUnits, toBytes } from "viem";
import {
  ACTION_TEMPLATES,
  ADDRESSES,
  describeAction,
  erc20Abi,
  partnerVerification,
  uploraEscrowAbi,
  type ActionConfig,
  type CampaignMetadata,
  type Category,
} from "@uplora/shared";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea, Toggle } from "@/components/ui/Field";
import { ESCROW_ADDRESS, publicClient } from "@/lib/chain";
import { fmtDuration } from "@/lib/format";
import { useTx } from "@/lib/useTx";
import { useWallet } from "@/lib/wallet";

const STEPS = ["Action", "Eligibility", "Rewards & retention", "Fund", "Review & launch"] as const;

type Template = ActionConfig["kind"];

type Form = {
  template: Template;
  title: string;
  description: string;
  category: Category;
  partnerName: string;
  partnerUrl: string;
  minUsd: string;
  market: keyof typeof ADDRESSES.QIELEND_MARKETS;
  genContract: string;
  genEvent: string;
  genUserArg: string;
  genValueArg: string;
  genMinValue: string;
  requireQieId: boolean;
  minTxCount: string;
  reward: string;
  completionPct: number;
  retentionHours: string;
  maxParticipants: string;
  durationDays: string;
  budget: string;
};

const initial: Form = {
  template: "qiedex_swap",
  title: "Make your first swap on QIEDex",
  description: "Swap any pair on QIEDex. Come back and swap again after the retention window to earn the larger share.",
  category: "trading",
  partnerName: "QIEDex",
  partnerUrl: ACTION_TEMPLATES.qiedex_swap.partner.url,
  minUsd: "1",
  market: "QUSDC",
  genContract: "",
  genEvent: "",
  genUserArg: "tx.from",
  genValueArg: "",
  genMinValue: "",
  requireQieId: false,
  minTxCount: "0",
  reward: "1",
  completionPct: 30,
  retentionHours: "24",
  maxParticipants: "",
  durationDays: "7",
  budget: "20",
};

export default function NewCampaignPage() {
  const router = useRouter();
  const w = useWallet();
  const { send, pending } = useTx();
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>(initial);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));

  const fee = useQuery({
    queryKey: ["feeBps"],
    enabled: !!ESCROW_ADDRESS,
    queryFn: () => publicClient.readContract({ address: ESCROW_ADDRESS!, abi: uploraEscrowAbi, functionName: "feeBps" }),
  });
  const balance = useQuery({
    queryKey: ["qusdc", w.address],
    enabled: !!w.address,
    queryFn: () => publicClient.readContract({ address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "balanceOf", args: [w.address!] }),
  });

  const pickTemplate = (t: Template) => {
    if (t === "qiedex_swap")
      setF((s) => ({ ...s, template: t, partnerName: "QIEDex", partnerUrl: ACTION_TEMPLATES.qiedex_swap.partner.url, category: "trading", title: "Make your first swap on QIEDex" }));
    else if (t === "qielend_supply")
      setF((s) => ({ ...s, template: t, partnerName: "QIELend", partnerUrl: ACTION_TEMPLATES.qielend_supply.partner.url, category: "lending", title: "Supply QUSDC on QIELend", description: "Supply to a QIELend market. Return after the retention window and supply again to earn the larger share." }));
    else setF((s) => ({ ...s, template: t, partnerName: "", partnerUrl: "https://", category: "new", title: "" }));
  };

  const action: ActionConfig | null = useMemo(() => {
    if (f.template === "qiedex_swap") return { kind: "qiedex_swap", minUsd: Number(f.minUsd) || 0 };
    if (f.template === "qielend_supply") return { kind: "qielend_supply", market: f.market, minUsd: Number(f.minUsd) || 0 };
    if (!isAddress(f.genContract)) return null;
    return {
      kind: "generic_event",
      contract: f.genContract,
      event: f.genEvent.trim().startsWith("event ") ? f.genEvent.trim() : `event ${f.genEvent.trim()}`,
      userArg: f.genUserArg.trim(),
      ...(f.genValueArg.trim() ? { valueArg: f.genValueArg.trim(), minValue: f.genMinValue.trim() || "0" } : {}),
    };
  }, [f]);

  // numbers
  const feeBps = Number(fee.data ?? 500);
  const reward = Number(f.reward) || 0;
  const budget = Number(f.budget) || 0;
  const net = budget * (1 - feeBps / 10_000);
  const feeAmt = budget - net;
  const usersCovered = reward > 0 ? Math.floor(net / reward + 1e-9) : 0;
  const retentionSec = Math.round((Number(f.retentionHours) || 0) * 3600);
  const completionAmt = (reward * f.completionPct) / 100;

  // validation per step
  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!f.title.trim()) e.title = "Give the quest a title.";
    if (f.title.length > 80) e.title = "Keep the title under 80 characters.";
    if (!f.partnerName.trim()) e.partnerName = "Name the dApp users will visit.";
    try {
      const u = new URL(f.partnerUrl);
      if (u.protocol !== "https:") e.partnerUrl = "Use an https:// link.";
    } catch {
      e.partnerUrl = "Enter a full link, like https://app.example.com";
    }
    if (f.template !== "generic_event" && !(Number(f.minUsd) >= 0.1)) e.minUsd = "Minimum is $0.10.";
    if (f.template === "generic_event") {
      if (!isAddress(f.genContract)) e.genContract = "Enter the contract address (0x…).";
      try {
        const ev = parseAbiItem(f.genEvent.trim().startsWith("event ") ? f.genEvent.trim() : `event ${f.genEvent.trim()}`);
        if (ev.type !== "event") throw new Error();
        const names = ev.inputs.map((i) => i.name);
        if (f.genUserArg !== "tx.from" && !names.includes(f.genUserArg)) e.genUserArg = `Pick one of: tx.from, ${names.join(", ")}`;
        if (f.genValueArg && !names.includes(f.genValueArg)) e.genValueArg = `Not an argument of this event.`;
      } catch {
        e.genEvent = "Write the event like: Deposit(address indexed user, uint256 amount)";
      }
    }
    if (!(Number(f.minTxCount) >= 0)) e.minTxCount = "Enter 0 or more.";
    if (!(reward >= 0.01)) e.reward = "Reward must be at least 0.01 QUSDC.";
    if (!(retentionSec >= 3600)) e.retentionHours = "Use at least 1 hour.";
    if (!(Number(f.durationDays) > 0 && Number(f.durationDays) <= 90)) e.durationDays = "Between 1 and 90 days.";
    if (f.maxParticipants && !(Number(f.maxParticipants) >= 1)) e.maxParticipants = "Leave empty for no cap.";
    if (usersCovered < 1) e.budget = "Budget must cover at least one full reward after the fee.";
    if (balance.data !== undefined && parseUnits(String(budget || 0), 6) > balance.data) e.budget = "That's more QUSDC than this wallet holds.";
    return e;
  }, [f, reward, retentionSec, usersCovered, budget, balance.data]);

  const stepFields: (keyof Form)[][] = [
    ["title", "partnerName", "partnerUrl", "minUsd", "genContract", "genEvent", "genUserArg", "genValueArg"],
    ["minTxCount"],
    ["reward", "retentionHours", "durationDays", "maxParticipants"],
    ["budget"],
    [],
  ];
  const stepValid = (i: number) => stepFields[i].every((k) => !errors[k]);
  const [touched, setTouched] = useState(false);
  const next = () => {
    setTouched(true);
    if (stepValid(step)) {
      setTouched(false);
      setStep((s) => Math.min(s + 1, STEPS.length - 1));
    }
  };
  const err = (k: keyof Form) => (touched ? errors[k] : undefined);

  const launch = async () => {
    if (!ESCROW_ADDRESS || !action) return;
    const gross = parseUnits(String(budget), 6);
    const allowance = await publicClient.readContract({ address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "allowance", args: [w.address!, ESCROW_ADDRESS] });
    if (allowance < gross) {
      const ok = await send(
        { address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "approve", args: [ESCROW_ADDRESS, gross] },
        { pending: "Approving QUSDC", success: "QUSDC approved" },
        "approve",
      );
      if (!ok) return;
    }
    const metadata: CampaignMetadata = {
      v: 1,
      title: f.title.trim(),
      description: f.description.trim(),
      category: f.category,
      partner: { name: f.partnerName.trim(), url: f.partnerUrl.trim() },
      action,
      eligibility: { requireQieId: f.requireQieId, minTxCount: Number(f.minTxCount) || 0 },
    };
    const now = Math.floor(Date.now() / 1000);
    const receipt = await send(
      {
        address: ESCROW_ADDRESS,
        abi: uploraEscrowAbi,
        functionName: "createCampaign",
        args: [
          {
            token: ADDRESSES.QUSDC,
            rewardPerUser: parseUnits(String(reward), 6),
            completionBps: f.completionPct * 100,
            startTime: BigInt(now - 60),
            endTime: BigInt(now + Math.round(Number(f.durationDays) * 86400)),
            retentionWindow: BigInt(retentionSec),
            maxParticipants: Number(f.maxParticipants) || 0,
            actionConfigHash: keccak256(toBytes(JSON.stringify({ action: metadata.action, eligibility: metadata.eligibility }))),
            metadata: JSON.stringify(metadata),
            initialFunding: gross,
          },
        ],
      },
      { pending: "Launching campaign", success: "Campaign is live" },
      "create",
    );
    if (!receipt) return;
    for (const log of receipt.logs) {
      try {
        const ev = decodeEventLog({ abi: uploraEscrowAbi, data: log.data, topics: log.topics });
        if (ev.eventName === "CampaignCreated") {
          router.push(`/dashboard/campaigns/${(ev.args as { campaignId: bigint }).campaignId}`);
          return;
        }
      } catch {}
    }
    router.push("/dashboard");
  };

  const partner = partnerVerification(f.partnerUrl);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Dashboard
      </Link>
      <h1 className="mt-4 font-display text-[40px] leading-none tracking-[-0.01em]">Launch a campaign</h1>
      <p className="mt-2 text-[15px] text-muted">Pick an on-chain action, set the reward, fund it. Uplora handles indexing and verification.</p>

      {/* stepper */}
      <ol className="mt-3 flex gap-1.5 sm:mt-8" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li key={label} className="flex-1">
            <button
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              className="group w-full py-5 text-left disabled:cursor-default sm:py-0"
              aria-current={i === step ? "step" : undefined}
            >
              <span className="block h-1 overflow-hidden rounded-full bg-line">
                <motion.span className="block h-full bg-brand" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.25 }} />
              </span>
              <span className={`mt-2 hidden text-[12px] font-medium sm:block ${i === step ? "text-ink" : i < step ? "text-ink-2 group-hover:text-brand" : "text-faint"}`}>
                {i + 1}. {label}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[12px] font-medium text-ink sm:hidden">
        Step {step + 1} of {STEPS.length}: {STEPS[step]}
      </p>

      <div className="card mt-6 p-5 sm:p-7">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.18 }}>
            {step === 0 && (
              <div className="space-y-5">
                <div>
                  <p className="text-[13px] font-medium text-ink-2">Action template</p>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-3" role="radiogroup">
                    {(
                      [
                        { k: "qiedex_swap", icon: ArrowLeftRight, title: "QIEDex swap", body: "Any swap above a USD minimum" },
                        { k: "qielend_supply", icon: Landmark, title: "QIELend supply", body: "Supply to a lending market" },
                        { k: "generic_event", icon: Code2, title: "Custom event", body: "Any contract event on QIE" },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.k}
                        role="radio"
                        aria-checked={f.template === t.k}
                        onClick={() => pickTemplate(t.k)}
                        className={`rounded-xl border p-3.5 text-left transition-colors ${f.template === t.k ? "border-brand bg-lavender/60 ring-1 ring-brand" : "border-line hover:border-line-strong"}`}
                      >
                        <t.icon className={`size-5 ${f.template === t.k ? "text-brand" : "text-muted"}`} />
                        <p className="mt-2 text-sm font-medium">{t.title}</p>
                        <p className="text-[12px] text-muted">{t.body}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {f.template !== "generic_event" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Minimum value" hint="Priced with QUSDC at $1 and QIE Oracle for other assets." error={err("minUsd")} htmlFor="minUsd">
                      <Input id="minUsd" inputMode="decimal" value={f.minUsd} onChange={(e) => set("minUsd", e.target.value)} suffix="USD" />
                    </Field>
                    {f.template === "qielend_supply" && (
                      <Field label="Market" htmlFor="market">
                        <Select id="market" value={f.market} onChange={(e) => set("market", e.target.value as Form["market"])}>
                          {Object.keys(ADDRESSES.QIELEND_MARKETS).map((m) => (
                            <option key={m}>{m}</option>
                          ))}
                        </Select>
                      </Field>
                    )}
                  </div>
                )}

                {f.template === "generic_event" && (
                  <div className="space-y-4 rounded-xl bg-sunken/60 p-4">
                    <Field label="Contract address" error={err("genContract")} htmlFor="gc">
                      <Input id="gc" className="font-mono" placeholder="0x…" value={f.genContract} onChange={(e) => set("genContract", e.target.value.trim())} />
                    </Field>
                    <Field label="Event" hint="Exactly as declared in Solidity." error={err("genEvent")} htmlFor="ge">
                      <Input id="ge" className="font-mono text-[13px]" placeholder="Deposit(address indexed user, uint256 amount)" value={f.genEvent} onChange={(e) => set("genEvent", e.target.value)} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Field label="User argument" hint="Or tx.from" error={err("genUserArg")} htmlFor="gu">
                        <Input id="gu" className="font-mono" value={f.genUserArg} onChange={(e) => set("genUserArg", e.target.value)} />
                      </Field>
                      <Field label="Value argument" hint="Optional" error={err("genValueArg")} htmlFor="gv">
                        <Input id="gv" className="font-mono" value={f.genValueArg} onChange={(e) => set("genValueArg", e.target.value)} />
                      </Field>
                      <Field label="Minimum (raw units)" hint="Integer, token decimals included" htmlFor="gm">
                        <Input id="gm" className="font-mono" inputMode="numeric" value={f.genMinValue} onChange={(e) => set("genMinValue", e.target.value.replace(/\D/g, ""))} />
                      </Field>
                    </div>
                  </div>
                )}

                <div className="h-px bg-line" />
                <Field label="Quest title" error={err("title")} htmlFor="title">
                  <Input id="title" value={f.title} maxLength={80} onChange={(e) => set("title", e.target.value)} />
                </Field>
                <Field label="Description" hint="What users do and why it's worth it." htmlFor="desc">
                  <Textarea id="desc" value={f.description} maxLength={400} onChange={(e) => set("description", e.target.value)} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-[1fr_1.4fr_auto]">
                  <Field label="dApp name" error={err("partnerName")} htmlFor="pn">
                    <Input id="pn" value={f.partnerName} onChange={(e) => set("partnerName", e.target.value)} />
                  </Field>
                  <Field
                    label="Link users will open"
                    error={err("partnerUrl")}
                    hint={partner.verified ? <span className="inline-flex items-center gap-1 text-brand"><ShieldCheck className="size-3.5" />Verified partner domain</span> : "Unlisted domains show an “unverified link” warning to users."}
                    htmlFor="pu"
                  >
                    <Input id="pu" value={f.partnerUrl} onChange={(e) => set("partnerUrl", e.target.value)} />
                  </Field>
                  <Field label="Category" htmlFor="cat">
                    <Select id="cat" value={f.category} onChange={(e) => set("category", e.target.value as Category)}>
                      <option value="trading">Trading</option>
                      <option value="lending">Lending</option>
                      <option value="defi">DeFi</option>
                      <option value="new">New dApp</option>
                      <option value="other">Other</option>
                    </Select>
                  </Field>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <Toggle
                  checked={f.requireQieId}
                  onChange={(v) => set("requireQieId", v)}
                  label="Require a QIE ID"
                  description="Only wallets holding a .qie name can take part. Checked on-chain against the QIE ID registry. This is a Sybil filter, not proof of a unique human."
                />
                <Field label="Minimum past transactions" hint="Filters out brand-new wallets. 0 turns it off." error={err("minTxCount")} htmlFor="mtx">
                  <Input id="mtx" inputMode="numeric" value={f.minTxCount} onChange={(e) => set("minTxCount", e.target.value.replace(/\D/g, ""))} />
                </Field>
                <p className="rounded-lg bg-sunken px-3 py-2.5 text-[13px] text-muted">
                  QIE doesn&apos;t expose a separate “verified human” (QIE Pass) check on-chain yet, so Uplora uses QIE ID ownership plus wallet history.
                </p>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Reward per user" error={err("reward")} htmlFor="rw">
                    <Input id="rw" inputMode="decimal" value={f.reward} onChange={(e) => set("reward", e.target.value)} suffix="QUSDC" />
                  </Field>
                  <Field label="Max participants" hint="Leave empty to let the budget decide." error={err("maxParticipants")} htmlFor="mp">
                    <Input id="mp" inputMode="numeric" placeholder="No cap" value={f.maxParticipants} onChange={(e) => set("maxParticipants", e.target.value.replace(/\D/g, ""))} />
                  </Field>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[13px] font-medium text-ink-2">
                    <label htmlFor="split">Completion / retention split</label>
                    <span className="font-mono tnum">{f.completionPct}% / {100 - f.completionPct}%</span>
                  </div>
                  <input id="split" type="range" min={10} max={90} step={5} value={f.completionPct} onChange={(e) => set("completionPct", Number(e.target.value))} className="mt-3 w-full accent-[var(--color-brand)]" />
                  <p className="mt-1 text-[12px] text-muted tnum">
                    Users get {completionAmt.toFixed(2)} QUSDC on completion and {(reward - completionAmt).toFixed(2)} QUSDC when they return.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Retention window" hint={retentionSec >= 3600 ? `Users repeat the action at least ${fmtDuration(retentionSec)} after their first one.` : undefined} error={err("retentionHours")} htmlFor="rh">
                    <div className="flex gap-2">
                      <Input id="rh" inputMode="decimal" value={f.retentionHours} onChange={(e) => set("retentionHours", e.target.value)} suffix="hours" />
                      {[24, 72, 168].map((h) => (
                        <button key={h} type="button" onClick={() => set("retentionHours", String(h))} className={`h-11 shrink-0 rounded-lg border px-2.5 text-[12px] font-medium ${Number(f.retentionHours) === h ? "border-brand bg-lavender text-lavender-ink" : "border-line"}`}>
                          {h === 168 ? "7d" : h === 72 ? "3d" : "24h"}
                        </button>
                      ))}
                    </div>
                  </Field>
                  <Field label="Campaign length" error={err("durationDays")} htmlFor="dd">
                    <Input id="dd" inputMode="decimal" value={f.durationDays} onChange={(e) => set("durationDays", e.target.value)} suffix="days" />
                  </Field>
                </div>
                <RetentionTimingNote durationSec={Math.round((Number(f.durationDays) || 0) * 86400)} retentionSec={retentionSec} />
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <Field
                  label="Campaign budget"
                  hint={balance.data !== undefined ? <span className="tnum">Wallet balance: {(Number(balance.data) / 1e6).toLocaleString()} QUSDC</span> : w.address ? "Reading balance…" : "Connect a wallet to fund."}
                  error={err("budget")}
                  htmlFor="bg"
                >
                  <Input id="bg" inputMode="decimal" value={f.budget} onChange={(e) => set("budget", e.target.value)} suffix="QUSDC" />
                </Field>
                <dl className="divide-y divide-line rounded-xl border border-line text-sm">
                  {[
                    ["Budget you send", `${budget.toFixed(2)} QUSDC`],
                    [`Platform fee (${(feeBps / 100).toFixed(1)}%)`, `${feeAmt.toFixed(2)} QUSDC`],
                    ["Held in escrow for rewards", `${net.toFixed(2)} QUSDC`],
                    ["Users this covers", `${usersCovered}${f.maxParticipants ? ` (cap ${f.maxParticipants})` : ""}`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between px-4 py-3">
                      <dt className="text-muted">{k}</dt>
                      <dd className="font-mono tnum">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-[13px] text-muted">
                  When a user completes, Uplora reserves their full reward, so returning users are always paid. Unused budget is refundable 24 hours after the campaign ends. Top up any time while it runs.
                </p>
              </div>
            )}

            {step === 4 && action && (
              <div className="space-y-5">
                <div className="rounded-xl bg-lavender/60 p-5 text-[15px] leading-relaxed text-ink">
                  Uplora will hold <strong className="tnum">{net.toFixed(2)} QUSDC</strong> in escrow and send a{" "}
                  <strong className="tnum">{feeAmt.toFixed(2)} QUSDC</strong> platform fee to the treasury. Users who{" "}
                  <strong>{describeAction(action).toLowerCase()}</strong> get <strong className="tnum">{completionAmt.toFixed(2)} QUSDC</strong>, and{" "}
                  <strong className="tnum">{(reward - completionAmt).toFixed(2)} QUSDC</strong> more if they do it again at least {fmtDuration(retentionSec)} later. The campaign runs for{" "}
                  {f.durationDays} days and covers up to <strong className="tnum">{usersCovered}</strong> users.
                </div>
                <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  {[
                    ["Quest", f.title],
                    ["dApp", `${f.partnerName}${partner.verified ? " (verified)" : ""}`],
                    ["Eligibility", [f.requireQieId && "QIE ID", Number(f.minTxCount) > 0 && `${f.minTxCount}+ past txs`].filter(Boolean).join(", ") || "Open to all wallets"],
                    ["Token", "QUSDC"],
                  ].map(([k, v]) => (
                    <div key={k as string}>
                      <dt className="text-[12px] text-muted">{k}</dt>
                      <dd className="mt-0.5 font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <RetentionTimingNote durationSec={Math.round((Number(f.durationDays) || 0) * 86400)} retentionSec={retentionSec} />
                <p className="text-[13px] text-muted">
                  {f.template === "generic_event" ? "Your wallet will ask you to sign two transactions: approve QUSDC, then create the campaign." : "You'll sign up to two transactions: a QUSDC approval (if needed) and the campaign creation."} Reward terms can&apos;t change after launch; you can pause, extend, top up or end it.
                </p>
                {!ESCROW_ADDRESS && <p className="rounded-lg bg-pending-tint px-3 py-2.5 text-[13px] text-pending">The escrow contract isn&apos;t connected yet, so launching is disabled.</p>}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={next}>Continue</Button>
          ) : !w.address ? (
            <Button onClick={w.connect} loading={w.connecting}>Connect wallet</Button>
          ) : (
            <Button onClick={launch} loading={!!pending} disabled={!ESCROW_ADDRESS || Object.keys(errors).length > 0}>
              {pending === "approve" ? "Approving…" : pending === "create" ? "Launching…" : (
                <>
                  <Check className="size-4" /> Fund & launch
                </>
              )}
            </Button>
          )}
        </div>
        {step === STEPS.length - 1 && Object.keys(errors).length > 0 && (
          <p className="mt-3 text-right text-[12px] text-danger">Fix: {Object.values(errors)[0]}</p>
        )}
      </div>
    </div>
  );
}

/**
 * The contract keeps retention claims open until end + retention window + 24h, so a user who completes
 * on the last day can still return. This note makes that timing explicit, and warns when the campaign
 * is shorter than the window (every return then happens after the campaign has ended).
 */
function RetentionTimingNote({ durationSec, retentionSec }: { durationSec: number; retentionSec: number }) {
  if (!(durationSec > 0 && retentionSec > 0)) return null;
  const lastReturn = durationSec + retentionSec + 86_400;
  const short = durationSec < retentionSec;
  return (
    <p
      role={short ? "alert" : undefined}
      className={`rounded-lg px-3 py-2.5 text-[13px] ${short ? "bg-pending-tint text-pending" : "bg-sunken text-muted"}`}
    >
      {short
        ? `This campaign ends before its ${fmtDuration(retentionSec)} retention window, so every return will happen after it ends. That still works: users who complete can return and claim until ${fmtDuration(lastReturn)} after launch. Consider a longer campaign or a shorter window.`
        : `Users who complete on the last day can still return and claim the retention reward: claims stay open for ${fmtDuration(retentionSec)} + 24h after the campaign ends.`}
    </p>
  );
}
