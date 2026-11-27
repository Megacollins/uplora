import { errorResponse, json, loadIndex, publicCampaign } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/api/campaigns/[id]">) {
  try {
    const { id } = await ctx.params;
    const index = await loadIndex();
    if (!index) return json({ error: "Not deployed", code: "NOT_DEPLOYED" }, { status: 503 });
    const c = index.campaigns.get(id);
    if (!c) return json({ error: "This campaign does not exist.", code: "UNKNOWN_CAMPAIGN" }, { status: 404 });
    const claims = index.claims.filter((x) => x.campaignId === c.id);
    const funds = index.funds.filter((x) => x.campaignId === c.id);
    const refunds = index.refunds.filter((x) => x.campaignId === c.id);
    return json({ campaign: publicCampaign(index, c), claims, funds, refunds }, { cache: 5 });
  } catch (e) {
    return errorResponse(e);
  }
}
