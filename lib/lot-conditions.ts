export const LOT_CONDITIONS = ['New', 'Unworn', 'Pre-owned - excellent', 'Pre-owned - good', 'Pre-owned - fair'] as const

export type LotCondition = (typeof LOT_CONDITIONS)[number]

/** Matches a condition regardless of case. Anything else is rejected, never defaulted. */
export function parseLotCondition(value: unknown): LotCondition | null {
  if (typeof value !== 'string') return null
  const wanted = value.trim().toLowerCase()
  return LOT_CONDITIONS.find((condition) => condition.toLowerCase() === wanted) ?? null
}
