import 'server-only'

import { asc, eq, inArray } from 'drizzle-orm'
import { cms, type ProductEntry } from '@/lib/cms'
import { db } from '@/lib/db'
import { auctionLots, listingOverrides, listingPhotos, type AuctionLot } from '@/lib/db/schema'
import { CONDITIONS, conditionLabels, isOneOf, isPermittedPhoto, type Condition } from '@/lib/listing-rules'
import { isImportedLot } from '@/lib/imported-lots'

export type PublicLot = {
  id: number
  lotNumber: number
  brand: string
  model: string
  reference: string | null
  condition: string
  conditionReport: string
  documents: string | null
  estimateLowAED: number
  estimateHighAED: number
  photo: { src: string; alt: string; width: number; height: number }
}

type Eligibility = { condition: Condition; photo: PublicLot['photo'] } | null

/** A listing may be a lot only with a set condition and at least one permitted photo. */
async function eligibilityFor(slugs: string[]) {
  const result = new Map<string, Eligibility>()
  if (slugs.length === 0) return result
  const [overrides, photos] = await Promise.all([
    db.select().from(listingOverrides).where(inArray(listingOverrides.slug, slugs)),
    db.select().from(listingPhotos).where(inArray(listingPhotos.listingSlug, slugs)).orderBy(asc(listingPhotos.position)),
  ])
  const conditionBySlug = new Map(overrides.map((row) => [row.slug, row.condition]))
  for (const slug of slugs) {
    const condition = conditionBySlug.get(slug)
    const permitted = photos
      .filter((photo) => photo.listingSlug === slug && isPermittedPhoto(photo))
      .sort((a, b) => Number(b.isMain) - Number(a.isMain) || a.position - b.position)[0]
    result.set(
      slug,
      isOneOf(CONDITIONS, condition) && permitted
        ? { condition, photo: { src: `/api/listing-photos/${permitted.id}`, alt: permitted.altText, width: permitted.width, height: permitted.height } }
        : null,
    )
  }
  return result
}

export async function getEligibleLotListings() {
  const products = ((await cms.getEntries('products')) as ProductEntry[]).filter((product) => product.data.status === 'published')
  const eligibility = await eligibilityFor(products.map((product) => product.slug))
  return products
    .filter((product) => eligibility.get(product.slug))
    .map((product) => ({ slug: product.slug, label: `${product.data.brand} ${product.data.model}` }))
    .sort((a, b) => a.label.localeCompare(b.label))
}

export async function isEligibleLotListing(slug: string) {
  const product = (await cms.getEntries('products') as ProductEntry[]).find((entry) => entry.slug === slug)
  if (!product || product.data.status !== 'published') return false
  return Boolean((await eligibilityFor([slug])).get(slug))
}

export async function getLotRows(auctionDate: string): Promise<AuctionLot[]> {
  return db.select().from(auctionLots).where(eq(auctionLots.auctionDate, auctionDate)).orderBy(asc(auctionLots.lotNumber))
}

/** Public catalogue. Eligibility is re-checked on every read, so a lot disappears if its photo permission or condition is removed. */
export async function getPublicLots(auctionDate: string): Promise<PublicLot[]> {
  const rows = (await getLotRows(auctionDate)).filter((row) => isImportedLot(row.listingSlug))
  if (rows.length === 0) return []
  const products = new Map(((await cms.getEntries('products')) as ProductEntry[]).map((product) => [product.slug, product]))
  const eligibility = await eligibilityFor(rows.map((row) => row.listingSlug))

  return rows.flatMap((row) => {
    const product = products.get(row.listingSlug)
    const eligible = eligibility.get(row.listingSlug)
    if (!product || product.data.status !== 'published' || !eligible) return []
    return [{
      id: row.id,
      lotNumber: row.lotNumber,
      brand: product.data.brand,
      model: product.data.model,
      reference: product.data.reference ?? null,
      condition: conditionLabels[eligible.condition],
      conditionReport: row.conditionReport,
      documents: row.documents,
      estimateLowAED: row.estimateLowAED,
      estimateHighAED: row.estimateHighAED,
      photo: eligible.photo,
    }]
  })
}
