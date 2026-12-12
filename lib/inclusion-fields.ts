export const INCLUSION_FIELDS = [
  { key: 'box', label: 'Box' },
  { key: 'papers', label: 'Papers' },
  { key: 'conditionReport', label: 'Condition report' },
  { key: 'invoice', label: 'Invoice' },
] as const

export type InclusionKey = (typeof INCLUSION_FIELDS)[number]['key']
export type Inclusions = Record<InclusionKey, boolean | null>

export const EMPTY_INCLUSIONS: Inclusions = { box: null, papers: null, conditionReport: null, invoice: null }

export function hasAnyInclusion(values: Inclusions) {
  return INCLUSION_FIELDS.some(({ key }) => values[key] !== null)
}
