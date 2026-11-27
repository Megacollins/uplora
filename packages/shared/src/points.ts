/**
 * Uplora points.
 *
 *   points = 1 × (QUSDC claimed at COMPLETION)
 *          + 1.5 × (QUSDC claimed at RETENTION)
 *
 * Retention claims earn a 50% bonus because coming back is the behaviour Uplora rewards.
 * Points come only from verified on-chain RewardClaimed events, so they cannot be farmed off-chain.
 */
export const POINTS_PER_UNIT = { completion: 1, retention: 1.5 } as const;

export const POINTS_FORMULA_TEXT =
  "1 point per QUSDC claimed on completion, 1.5 points per QUSDC claimed on retention.";

export function pointsFor(stage: 0 | 1, amountUnits: number): number {
  return amountUnits * (stage === 0 ? POINTS_PER_UNIT.completion : POINTS_PER_UNIT.retention);
}
