import { isAddress } from "viem";
import { signClaim } from "@uplora/worker";
import { client, errorResponse, json, rateLimited } from "@/lib/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Returns an EIP-712 claim signature when the verifier confirms the stage is claimable.
 * No login is needed: the contract always pays the `user` in the signature, never the caller.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/quests/[id]/claim">) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { user?: string; stage?: number };
  if (!/^\d+$/.test(id) || !body.user || !isAddress(body.user) || (body.stage !== 0 && body.stage !== 1))
    return json({ error: "Bad request" }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (rateLimited(`claim:${ip}`, 20, 60_000) || rateLimited(`claim:${body.user}`, 6, 60_000))
    return json({ error: "Too many claim requests. Wait a minute and try again." }, { status: 429 });
  try {
    return json(await signClaim(client(), BigInt(id), body.user, body.stage));
  } catch (e) {
    return errorResponse(e);
  }
}
