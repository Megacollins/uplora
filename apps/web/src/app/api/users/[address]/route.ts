import { getAddress, isAddress } from "viem";
import { ADDRESSES, erc721BalanceAbi, pointsFor } from "@uplora/shared";
import { client, errorResponse, json, loadIndex } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/api/users/[address]">) {
  const { address } = await ctx.params;
  if (!isAddress(address)) return json({ error: "Bad address" }, { status: 400 });
  const user = getAddress(address);
  try {
    const [index, qieIdBal] = await Promise.all([
      loadIndex(),
      client()
        .readContract({ address: ADDRESSES.QIE_ID_REGISTRY, abi: erc721BalanceAbi, functionName: "balanceOf", args: [user] })
        .catch(() => null),
    ]);
    const claims = index ? index.claims.filter((c) => c.user === user).sort((a, b) => b.timestamp - a.timestamp) : [];
    const points = claims.reduce((p, c) => p + pointsFor(c.stage, Number(c.amount) / 1e6), 0);
    const earned = claims.reduce((s, c) => s + c.amount, 0n);
    const campaignIds = [...new Set(claims.map((c) => c.campaignId.toString()))];
    const campaigns = index ? campaignIds.map((id) => index.campaigns.get(id)).filter(Boolean) : [];
    return json({
      user,
      qieIdHolder: qieIdBal === null ? null : qieIdBal > 0n,
      points: Math.round(points * 100) / 100,
      earned,
      claims,
      campaigns,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
