import { receiptImage, RECEIPT_SIZE } from "@/lib/receiptImage";
import { getReceipt } from "@/lib/server";

export const alt = "Uplora return receipt";
export const size = RECEIPT_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string; user: string }> }) {
  const { id, user } = await params;
  return receiptImage(await getReceipt(id, user).catch(() => null));
}
