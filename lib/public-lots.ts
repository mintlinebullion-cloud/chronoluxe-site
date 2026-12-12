import 'server-only'

import { and, asc, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { importedLotsPublic, listingPhotos } from '@/lib/db/schema'
import { isPermittedPhoto } from '@/lib/listing-rules'
import { parseLotCondition, type LotCondition } from '@/lib/lot-conditions'

export type PublicImportedLot = {
  slug: string
  lotNo: number
  category: string
  brand: string
  model: string
  reference: string | null
  condition: LotCondition
  publicNotes: string | null
  boxAndPapers: boolean
  startingBidAED: number | null
  photos: { id: number; src: string; alt: string; width: number; height: number }[]
}

/** Every public read names its columns; private columns do not exist in this view. */
const publicColumns = {
  slug: importedLotsPublic.slug,
  lotNo: importedLotsPublic.lotNo,
  category: importedLotsPublic.category,
  brand: importedLotsPublic.brand,
  model: importedLotsPublic.model,
  reference: importedLotsPublic.reference,
  condition: importedLotsPublic.condition,
  boxAndPapers: importedLotsPublic.boxAndPapers,
  startingBidAED: importedLotsPublic.startingBidAED,
}

const columnsWithNotes = { ...publicColumns, publicNotes: importedLotsPublic.publicNotes }

/** Before scripts/007 has been run the view has no public_notes column; read without it. */
async function selectLots<T>(read: (columns: typeof publicColumns) => Promise<T>): Promise<T> {
  try {
    return await read(columnsWithNotes)
  } catch (error) {
    const { code, cause } = (error ?? {}) as { code?: string; cause?: { code?: string } }
    if ((code ?? cause?.code) !== '42703') throw error
    return read(publicColumns)
  }
}

const photoColumns = {
  id: listingPhotos.id,
  listingSlug: listingPhotos.listingSlug,
  source: listingPhotos.source,
  permissionBy: listingPhotos.permissionBy,
  altText: listingPhotos.altText,
  width: listingPhotos.width,
  height: listingPhotos.height,
  isMain: listingPhotos.isMain,
  position: listingPhotos.position,
}

export function validPrice(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null
}

async function withOwnerPhotos(rows: (typeof publicColumns extends infer C ? { [K in keyof C]: unknown } : never)[]) {
  // A row with a condition the site does not know is hidden rather than relabelled.
  const lots = (rows as (Omit<PublicImportedLot, 'photos' | 'condition' | 'publicNotes'> & { condition: unknown; publicNotes?: string | null })[]).flatMap((row) => {
    const condition = parseLotCondition(row.condition)
    return condition ? [{ ...row, condition, publicNotes: row.publicNotes ?? null }] : []
  })
  if (lots.length === 0) return []
  const photos = await db
    .select(photoColumns)
    .from(listingPhotos)
    .where(and(inArray(listingPhotos.listingSlug, lots.map((lot) => lot.slug)), eq(listingPhotos.source, 'owner')))
    .orderBy(asc(listingPhotos.position))

  const photosBySlug = new Map<string, typeof photos>()
  for (const photo of photos) {
    if (!isPermittedPhoto(photo)) continue
    photosBySlug.set(photo.listingSlug, [...(photosBySlug.get(photo.listingSlug) ?? []), photo])
  }

  return lots
    .map((lot) => ({
      ...lot,
      startingBidAED: validPrice(lot.startingBidAED),
      photos: (photosBySlug.get(lot.slug) ?? [])
        .sort((a, b) => Number(b.isMain) - Number(a.isMain) || a.position - b.position)
        .map((photo) => ({ id: photo.id, src: `/api/listing-photos/${photo.id}`, alt: photo.altText, width: photo.width, height: photo.height })),
    }))
    .filter((lot) => lot.photos.length > 0)
}

/** Lots without an owner photo are not public. Returns [] until the migration has been run. */
export async function getPublicImportedLots(): Promise<PublicImportedLot[]> {
  try {
    const rows = await selectLots((columns) => db.select(columns).from(importedLotsPublic).orderBy(asc(importedLotsPublic.lotNo)))
    return await withOwnerPhotos(rows)
  } catch (error) {
    console.error('Imported lot lookup failed', error)
    return []
  }
}

export async function getPublicImportedLot(slug: string): Promise<PublicImportedLot | null> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null
  try {
    const rows = await selectLots((columns) => db.select(columns).from(importedLotsPublic).where(eq(importedLotsPublic.slug, slug)))
    return (await withOwnerPhotos(rows))[0] ?? null
  } catch (error) {
    console.error('Imported lot lookup failed', error)
    return null
  }
}

/** Used by the photo route: a photo is public only if it is an owner photo on a public imported lot. */
export async function isPublicImportedLotSlug(slug: string) {
  try {
    const rows = await db.select({ slug: importedLotsPublic.slug }).from(importedLotsPublic).where(eq(importedLotsPublic.slug, slug))
    return rows.length > 0
  } catch {
    return false
  }
}
