/** Turn wallet / contract errors into sentences people can act on. */
export function txErrorMessage(e: unknown): string {
  const err = e as { code?: number; shortMessage?: string; message?: string; cause?: { code?: number } };
  const code = err?.code ?? err?.cause?.code;
  const text = `${err?.shortMessage ?? ""} ${err?.message ?? ""}`;
  if (code === 4001 || /User (rejected|denied)/i.test(text)) return "You cancelled the transaction in your wallet.";
  if (/insufficient funds/i.test(text)) return "Not enough QIE in this wallet to pay the network fee.";
  if (/transfer amount exceeds balance|exceeds balance/i.test(text)) return "Not enough QUSDC in this wallet.";
  if (/allowance/i.test(text)) return "QUSDC approval is missing or too low. Approve and try again.";
  const custom: Record<string, string> = {
    AlreadyClaimed: "This reward has already been claimed.",
    BudgetExhausted: "This campaign has run out of budget for new participants.",
    MaxParticipantsReached: "This campaign is full.",
    CampaignIsPaused: "The campaign owner has paused this campaign.",
    ClaimPeriodClosed: "The claim period for this campaign has closed.",
    SignatureExpired: "Your claim approval expired. Request it again.",
    InvalidSignature: "Claim approval was rejected by the contract. Request it again.",
    CompletionRequired: "Claim the completion reward first.",
    RefundTooEarly: "Refunds open 24 hours after the campaign ends.",
    NothingToRefund: "There's nothing left to refund.",
    NotCampaignOwner: "Only the campaign owner can do this.",
    TokenNotAllowed: "This token isn't supported yet.",
    InvalidParams: "Some campaign settings aren't valid. Check the dates and amounts.",
    CampaignNotActive: "The campaign isn't active.",
  };
  for (const [k, v] of Object.entries(custom)) if (text.includes(k)) return v;
  if (/fetch|network|timeout|HTTP request failed/i.test(text)) return "Couldn't reach the QIE network. Check your connection and try again.";
  return "The transaction failed. Nothing was charged except possibly the network fee.";
}
