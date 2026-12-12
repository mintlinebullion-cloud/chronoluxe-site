export const INVENTORY_STATUSES = ['available', 'reserved', 'sold'] as const
export const CONDITIONS = ['new', 'pre-owned', 'vintage'] as const
export const PERMITTED_SOURCES = ['owner', 'supplier', 'brand-press'] as const

export type InventoryStatus = (typeof INVENTORY_STATUSES)[number]
export type Condition = (typeof CONDITIONS)[number]
export type PermittedSource = (typeof PERMITTED_SOURCES)[number]

export const sourceLabels: Record<string, string> = {
  owner: 'Owner',
  supplier: 'Supplier',
  'brand-press': 'Brand press',
  illustrative: 'Illustrative (placeholder)',
}

export const conditionLabels: Record<Condition, string> = {
  new: 'New',
  'pre-owned': 'Pre-owned',
  vintage: 'Vintage',
}

export function isOneOf<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (values as readonly string[]).includes(value)
}

/** A photo counts toward Buy now only with a real source AND a recorded permission. */
export function isPermittedPhoto(photo: { source: string; permissionBy: string | null }) {
  return isOneOf(PERMITTED_SOURCES, photo.source) && Boolean(photo.permissionBy?.trim())
}

export type BuyNowInput = {
  contentStatus: 'draft' | 'published'
  category: string
  ownerPublish: boolean
  priceAED: number | null | undefined
  inventoryStatus: string | null | undefined
  condition: string | null | undefined
  permittedPhotoCount: number
}

export type Readiness = { ready: boolean; missing: string[] }

/** The single Buy-now rule used by the public page, checkout, and the admin badges. */
export function evaluateBuyNow(input: BuyNowInput): Readiness {
  const missing: string[] = []
  if (input.contentStatus !== 'published') missing.push('Listing is a draft in content')
  if (input.category === 'auctions') missing.push('Auction lots are enquiry-only')
  if (!input.ownerPublish) missing.push('Publish is off')
  const price = input.priceAED
  if (!(typeof price === 'number' && Number.isFinite(price) && price > 0)) missing.push('Price')
  if (input.inventoryStatus !== 'available') missing.push('Status “available”')
  if (!isOneOf(CONDITIONS, input.condition)) missing.push('Condition')
  if (input.permittedPhotoCount < 1) missing.push('Permitted photo')
  return { ready: missing.length === 0, missing }
}
