import { receiptImage } from "@/lib/receiptImage";
import { getReceipt } from "@/lib/server";

export const dynamic = "force-dynamic";

/** The return receipt as a downloadable 1200×675 PNG. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string; user: string }> }) {
  const { id, user } = await ctx.params;
  const r = await getReceipt(id, user).catch(() => null);
  const img = receiptImage(r);
  img.headers.set("content-disposition", `inline; filename="uplora-return-receipt-${id}.png"`);
  img.headers.set("cache-control", r ? "public, s-maxage=300" : "no-store");
  return img;
}
