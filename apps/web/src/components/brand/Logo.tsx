/**
 * Uplora symbol: a "U" whose right arm keeps climbing past the top and turns back,
 * the user who arrives, then returns. Drawn on a 32px grid so it holds up at favicon size.
 */
export function LogoMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="9" fill="var(--color-brand)" />
      <path
        d="M9.5 10v7.25a6.5 6.5 0 0 0 13 0V7.5"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M18.75 11.25 22.5 7.5l3.75 3.75" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      <span className="text-[19px] font-semibold tracking-[-0.03em] text-ink">uplora</span>
    </span>
  );
}
