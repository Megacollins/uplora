import "server-only";
import { NextResponse } from "next/server";
import { campaignStats, getClient, getIndex, VerifyError, type IndexedCampaign } from "@uplora/worker";

export const client = () => getClient();

/** JSON response that serialises bigint as string. */
export function json(data: unknown, init?: ResponseInit & { cache?: number }) {
  const body = JSON.stringify(data, (_, v) => (typeof v === "bigint" ? v.toString() : v));
  const headers = new Headers(init?.headers);
  headers.set("content-type", "application/json");
  headers.set("cache-control", init?.cache ? `public, s-maxage=${init.cache}, stale-while-revalidate=${init.cache * 4}` : "no-store");
  return new NextResponse(body, { ...init, headers });
}

export function errorResponse(e: unknown) {
  if (e instanceof VerifyError) {
    const status = e.code === "UNKNOWN_CAMPAIGN" ? 404 : e.code === "NOT_DEPLOYED" ? 503 : 409;
    return json({ error: e.message, code: e.code }, { status });
  }
  console.error(e);
  return json({ error: "We couldn't reach the QIE network just now. Try again in a moment.", code: "RPC" }, { status: 502 });
}

export async function loadIndex() {
  return getIndex(getClient());
}

export function publicCampaign(index: NonNullable<Awaited<ReturnType<typeof loadIndex>>>, c: IndexedCampaign) {
  return { ...c, stats: campaignStats(index, c) };
}

/** Tiny fixed-window rate limiter (per server instance). */
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now > h.reset) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return false;
  }
  h.n += 1;
  return h.n > max;
}
