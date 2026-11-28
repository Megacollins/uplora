import { ADDRESSES, erc20Abi } from "@uplora/shared";
import { campaignStats } from "@uplora/worker";
import { client, errorResponse, json, loadIndex } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Platform totals from contract events. The landing page shows these only when they are non-zero. */
export async function GET() {
  try {
    const index = await loadIndex();
    if (!index) return json({ deployed: false });
    const completions = index.claims.filter((c) => c.stage === 0).length;
    const retained = index.claims.filter((c) => c.stage === 1).length;
    const rewardsPaid = index.claims.reduce((s, c) => s + c.amount, 0n);
    const fees = index.funds.reduce((s, f) => s + f.fee, 0n);
    const users = new Set(index.claims.map((c) => c.user)).size;
    // same definition as the dashboard: (rewards paid + platform fees) ÷ users who claimed retention
    const costPerRetainedUser = retained ? (rewardsPaid + fees) / BigInt(retained) : null;
    const partners = [
      ...new Map(
        [...index.campaigns.values()].filter((c) => c.metadata).map((c) => [c.metadata!.partner.name, c.metadata!.partner.url]),
      ),
    ].map(([name, url]) => ({ name, url }));
    const activeCampaigns = [...index.campaigns.values()].filter((c) => campaignStats(index, c).status === "live").length;
    // QUSDC actually held by the escrow contract right now (null if the read fails; the page then shows "—")
    const escrowBalance = await client()
      .readContract({ address: ADDRESSES.QUSDC, abi: erc20Abi, functionName: "balanceOf", args: [index.escrow] })
      .catch(() => null);
    return json(
      { deployed: true, campaigns: index.campaigns.size, activeCampaigns, escrowBalance, completions, retained, users, rewardsPaid, fees, costPerRetainedUser, partners, syncedTo: index.syncedTo },
      { cache: 30 },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
