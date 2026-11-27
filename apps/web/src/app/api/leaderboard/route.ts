import { leaderboard } from "@uplora/worker";
import { errorResponse, json, loadIndex } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const index = await loadIndex();
    if (!index) return json({ deployed: false, rows: [] });
    return json({ deployed: true, rows: leaderboard(index).slice(0, 100) }, { cache: 15 });
  } catch (e) {
    return errorResponse(e);
  }
}
