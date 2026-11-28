/**
 * Illustrative quest shown in the landing-page hero preview. It is labelled "Example" on the page
 * and is not live data. Keep every number for that preview here so the cards stay consistent.
 */
export const EXAMPLE_QUEST = {
  partner: "QIEDex",
  title: "Make your first swap on QIEDex",
  minSwapUsd: 20,
  detectedSwapUsd: 24.8,
  totalReward: 10,
  /** Share of the reward paid on completion, in percent; the rest is paid on return. */
  completionPct: 30,
  token: "QUSDC",
  daysLeft: 4,
  returnAfterHours: 24,
  retentionOpensInHours: 23,
} as const;

/** Reward amounts derived from EXAMPLE_QUEST, so the split always adds up. */
export const exampleCompletionReward = (EXAMPLE_QUEST.totalReward * EXAMPLE_QUEST.completionPct) / 100;
export const exampleRetentionReward = EXAMPLE_QUEST.totalReward - exampleCompletionReward;

/** Plain amount: no trailing zeros for whole numbers (3, 7, 10), two decimals otherwise. */
export const fmtExampleAmount = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
/** USD amount with two decimals ($24.80) or none when whole ($20). */
export const fmtExampleUsd = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
