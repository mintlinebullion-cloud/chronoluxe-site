import { CONDITIONS, INVENTORY_STATUSES, isOneOf, type Condition, type InventoryStatus } from '@/lib/listing-rules'

export const SORTS = ['newest', 'price-asc', 'price-desc'] as const
export type Sort = (typeof SORTS)[number]

export const sortLabels: Record<Sort, string> = {
  newest: 'Newest',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
}

export const PAGE_SIZE = 24

export type CollectionQuery = {
  brand?: string
  availability?: InventoryStatus
  condition?: Condition
  min?: number
  max?: number
  sort: Sort
  page: number
}

export type RawSearchParams = Record<string, string | string[] | undefined>

function first(value: string | string[] | undefined) {
  return typeof value === 'string' ? value.trim() : undefined
}

function amount(value: string | string[] | undefined) {
  const text = first(value)?.replace(/[,\s]/g, '')
  if (!text || !/^\d{1,9}$/.test(text)) return undefined
  return Number(text)
}

export function parseCollectionQuery(raw: RawSearchParams): CollectionQuery {
  const brand = first(raw.brand)?.slice(0, 80) || undefined
  const availability = first(raw.availability)
  const condition = first(raw.condition)
  const sort = first(raw.sort)
  const page = amount(raw.page)
  let min = amount(raw.min)
  let max = amount(raw.max)
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min]

  return {
    brand,
    availability: isOneOf(INVENTORY_STATUSES, availability) ? availability : undefined,
    condition: isOneOf(CONDITIONS, condition) ? condition : undefined,
    min,
    max,
    sort: isOneOf(SORTS, sort) ? sort : 'newest',
    page: page && page > 0 ? page : 1,
  }
}

/** Builds a collection URL, leaving out defaults so shared links stay short. Filters reset the page unless one is given. */
export function collectionHref(basePath: string, query: CollectionQuery, overrides: Partial<CollectionQuery> = {}) {
  const next = { ...query, page: 1, ...overrides }
  const params = new URLSearchParams()
  if (next.brand) params.set('brand', next.brand)
  if (next.availability) params.set('availability', next.availability)
  if (next.condition) params.set('condition', next.condition)
  if (next.min !== undefined) params.set('min', String(next.min))
  if (next.max !== undefined) params.set('max', String(next.max))
  if (next.sort !== 'newest') params.set('sort', next.sort)
  if (next.page > 1) params.set('page', String(next.page))
  const search = params.toString()
  return search ? `${basePath}?${search}` : basePath
}
