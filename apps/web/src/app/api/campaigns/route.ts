import { errorResponse, json, loadIndex, publicCampaign } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const index = await loadIndex();
    if (!index) return json({ deployed: false, campaigns: [] });
    const campaigns = [...index.campaigns.values()].filter((c) => c.metadata).map((c) => publicCampaign(index, c));
    campaigns.sort((a, b) => b.createdAt - a.createdAt);
    return json({ deployed: true, escrow: index.escrow, campaigns }, { cache: 5 });
  } catch (e) {
    return errorResponse(e);
  }
}
