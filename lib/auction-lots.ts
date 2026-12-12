import 'server-only'

import { asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { auctionLots, type AuctionLot } from '@/lib/db/schema'
import { getPublicImportedLot, getPublicImportedLots } from '@/lib/public-lots'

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

/** Only imported lots are public, so only they can be assigned to a date. Each one already has an owner photo. */
export async function getEligibleLotListings() {
  return (await getPublicImportedLots()).map((lot) => ({ slug: lot.slug, label: `Lot ${lot.lotNo}: ${lot.brand} ${lot.model}` }))
}

export async function isEligibleLotListing(slug: string) {
  return Boolean(await getPublicImportedLot(slug))
}

export async function getLotRows(auctionDate: string): Promise<AuctionLot[]> {
  return db.select().from(auctionLots).where(eq(auctionLots.auctionDate, auctionDate)).orderBy(asc(auctionLots.lotNumber))
}

/** Public catalogue. Lots are re-read on every request, so one disappears if its owner photo is removed. */
export async function getPublicLots(auctionDate: string): Promise<PublicLot[]> {
  const rows = await getLotRows(auctionDate)
  if (rows.length === 0) return []
  const imported = new Map((await getPublicImportedLots()).map((lot) => [lot.slug, lot]))

  return rows.flatMap((row) => {
    const lot = imported.get(row.listingSlug)
    if (!lot) return []
    const [{ src, alt, width, height }] = lot.photos
    return [{
      id: row.id,
      lotNumber: row.lotNumber,
      brand: lot.brand,
      model: lot.model,
      reference: lot.reference,
      condition: lot.condition,
      conditionReport: row.conditionReport,
      documents: row.documents,
      estimateLowAED: row.estimateLowAED,
      estimateHighAED: row.estimateHighAED,
      photo: { src, alt, width, height },
    }]
  })
}
