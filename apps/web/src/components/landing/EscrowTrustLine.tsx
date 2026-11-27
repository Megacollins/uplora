import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { escrowAddressConfig, explorerAddress } from "@uplora/shared";
import { shortAddr } from "@/lib/format";

/** "Escrow contract: 0x1234…abcd ↗" from shared config. Renders nothing until an address is configured. */
export function EscrowTrustLine() {
  const escrow = escrowAddressConfig();
  if (!escrow) return null;
  return (
    <p className="mt-5 flex items-center justify-center gap-1.5 text-[13px] text-muted">
      <ShieldCheck className="size-4 text-brand" aria-hidden />
      Escrow contract:
      <a
        href={explorerAddress(escrow)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-0.5 font-mono text-ink-2 underline-offset-2 hover:text-brand hover:underline"
        aria-label={`Escrow contract ${escrow} on the QIE explorer`}
      >
        {shortAddr(escrow)}
        <ArrowUpRight className="size-3.5" aria-hidden />
      </a>
    </p>
  );
}
