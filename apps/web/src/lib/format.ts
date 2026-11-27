import { explorerAddress, explorerTx } from "@uplora/shared";

export const QUSDC_DECIMALS = 6;

export function fromUnits(raw: string | bigint, decimals = QUSDC_DECIMALS): number {
  return Number(BigInt(raw)) / 10 ** decimals;
}

export function fmtToken(raw: string | bigint, decimals = QUSDC_DECIMALS, max = 2): string {
  return fromUnits(raw, decimals).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: max });
}

export function fmtUsd(n: number): string {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n < 10 ? 2 : 0 });
}

export function fmtPct(n: number | null): string {
  return n === null ? "—" : `${(n * 100).toFixed(n < 0.1 && n > 0 ? 1 : 0)}%`;
}

export function shortAddr(a: string): string {
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

export function fmtDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

export function fmtDate(ts: number): string {
  return new Date(ts * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export { explorerAddress, explorerTx };
