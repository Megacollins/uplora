import { isAddress } from "viem";
import { getQuestStatus } from "@uplora/worker";
import { client, errorResponse, json, rateLimited } from "@/lib/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request, ctx: RouteContext<"/api/quests/[id]/status">) {
  const { id } = await ctx.params;
  const user = new URL(req.url).searchParams.get("user");
  if (!user || !isAddress(user) || !/^\d+$/.test(id)) return json({ error: "Bad request" }, { status: 400 });
  if (rateLimited(`status:${user}`, 30, 60_000)) return json({ error: "Too many checks. Wait a moment." }, { status: 429 });
  try {
    // short cache: claimed flags are read live from the contract, so a fresh claim shows up within seconds
    return json(await getQuestStatus(client(), BigInt(id), user, 3_000));
  } catch (e) {
    return errorResponse(e);
  }
}
