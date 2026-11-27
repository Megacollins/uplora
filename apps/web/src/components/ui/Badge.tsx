import type { ReactNode } from "react";

type Tone = "neutral" | "brand" | "success" | "pending" | "danger" | "outline";

const tones: Record<Tone, string> = {
  neutral: "bg-sunken text-ink-2",
  brand: "bg-lavender text-lavender-ink",
  success: "bg-success-tint text-success",
  pending: "bg-pending-tint text-pending",
  danger: "bg-danger-tint text-danger",
  outline: "border border-line text-muted",
};

export function Badge({ tone = "neutral", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[12px] font-medium leading-none ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}
