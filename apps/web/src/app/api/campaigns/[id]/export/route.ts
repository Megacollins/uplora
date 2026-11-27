import { loadIndex } from "@/lib/server";

export const dynamic = "force-dynamic";

/** CSV of every verified claim for a campaign, straight from RewardClaimed events. */
export async function GET(_req: Request, ctx: RouteContext<"/api/campaigns/[id]/export">) {
  const { id } = await ctx.params;
  const index = await loadIndex();
  const c = index?.campaigns.get(id);
  if (!index || !c) return new Response("Not found", { status: 404 });
  const rows = [["wallet", "stage", "amount_qusdc", "claimed_at_utc", "block", "tx_hash"]];
  for (const x of index.claims.filter((k) => k.campaignId === c.id)) {
    rows.push([
      x.user,
      x.stage === 0 ? "completion" : "retention",
      (Number(x.amount) / 1e6).toFixed(6),
      new Date(x.timestamp * 1000).toISOString(),
      x.blockNumber.toString(),
      x.txHash,
    ]);
  }
  const csv = rows.map((r) => r.join(",")).join("\n");
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="uplora-campaign-${id}.csv"`,
    },
  });
}
