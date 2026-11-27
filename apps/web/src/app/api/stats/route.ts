import { errorResponse, json, loadIndex } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Platform totals from contract events. The landing page shows these only when they are non-zero. */
export async function GET() {
  try {
    const index = await loadIndex();
    if (!index) return json({ deployed: false });
    const completions = index.claims.filter((c) => c.stage === 0).length;
    const retained = index.claims.filter((c) => c.stage === 1).length;
    const rewardsPaid = index.claims.reduce((s, c) => s + c.amount, 0n);
    const users = new Set(index.claims.map((c) => c.user)).size;
    return json(
      { deployed: true, campaigns: index.campaigns.size, completions, retained, users, rewardsPaid, syncedTo: index.syncedTo },
      { cache: 30 },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
