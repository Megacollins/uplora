import type { ComponentProps, ReactNode } from "react";

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-[13px] font-medium text-ink-2">
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {error ? <p className="mt-1.5 text-[12px] text-danger">{error}</p> : hint ? <p className="mt-1.5 text-[12px] text-muted">{hint}</p> : null}
    </div>
  );
}

const inputCls =
  "h-11 w-full rounded-[var(--radius-control)] border border-line bg-surface px-3 text-sm placeholder:text-faint focus:border-brand focus:outline-none disabled:bg-sunken";

export function Input({ className = "", suffix, ...p }: ComponentProps<"input"> & { suffix?: string }) {
  if (!suffix) return <input className={`${inputCls} ${className}`} {...p} />;
  return (
    <div className="relative">
      <input className={`${inputCls} pr-16 ${className}`} {...p} />
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[13px] text-muted">{suffix}</span>
    </div>
  );
}

export function Textarea({ className = "", ...p }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={`min-h-24 w-full rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2.5 text-sm placeholder:text-faint focus:border-brand focus:outline-none ${className}`}
      {...p}
    />
  );
}

export function Select({ className = "", children, ...p }: ComponentProps<"select">) {
  return (
    <select className={`${inputCls} appearance-none bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-9 ${className}`} {...p}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b6779' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
    >
      {children}
    </select>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line bg-surface p-4">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] text-muted">{description}</span>}
      </span>
      <span className="relative mt-0.5 shrink-0">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="block h-6 w-10 rounded-full bg-line-strong transition-colors peer-checked:bg-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand" />
        <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
      </span>
    </label>
  );
}
