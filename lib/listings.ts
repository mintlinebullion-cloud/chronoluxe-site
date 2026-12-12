import 'server-only'

import { asc, desc, eq, inArray } from 'drizzle-orm'
import { cms, type ProductEntry } from '@/lib/cms'
import { db } from '@/lib/db'
import { listingAudit, listingOverrides, listingPhotos, type ListingOverride, type ListingPhoto } from '@/lib/db/schema'
import { evaluateBuyNow, isPermittedPhoto, type Readiness } from '@/lib/listing-rules'
import { isImportedLot } from '@/lib/imported-lots'

export const SLUG_PATTERN = /^[a-z0-9-]{1,120}$/

export type PublicPhoto = { id: number; src: string; alt: string; width: number; height: number }

export type OwnerValues = {
  priceAED: number | null
  inventoryStatus: string | null
  condition: string | null
  authenticityDetails: string | null
  reference: string | null
  ownerPublish: boolean
}

export function ownerValues(row: ListingOverride | null | undefined): OwnerValues {
  return {
    priceAED: row?.priceAED == null ? null : Number(row.priceAED),
    inventoryStatus: row?.inventoryStatus ?? null,
    condition: row?.condition ?? null,
    authenticityDetails: row?.authenticityDetails ?? null,
    reference: row?.reference ?? null,
    ownerPublish: row?.ownerPublish ?? false,
  }
}

/** Owner values win; a field the owner has not set falls back to the content file (never to a default). */
function mergeProduct(product: ProductEntry, values: OwnerValues): ProductEntry {
  return {
    ...product,
    data: {
      ...product.data,
      priceAED: values.priceAED ?? product.data.priceAED,
      inventoryStatus: (values.inventoryStatus ?? product.data.inventoryStatus) as ProductEntry['data']['inventoryStatus'],
      condition: (values.condition ?? product.data.condition) as ProductEntry['data']['condition'],
      authenticityDetails: values.authenticityDetails ?? product.data.authenticityDetails,
      reference: values.reference ?? product.data.reference,
    },
  }
}

function readinessFor(product: ProductEntry, values: OwnerValues, photos: ListingPhoto[]): Readiness {
  const merged = mergeProduct(product, values)
  return evaluateBuyNow({
    contentStatus: product.data.status,
    category: product.data.category,
    ownerPublish: values.ownerPublish,
    priceAED: merged.data.priceAED,
    inventoryStatus: merged.data.inventoryStatus,
    condition: merged.data.condition,
    permittedPhotoCount: photos.filter(isPermittedPhoto).length,
  })
}

/** Readiness as it would be if Publish were turned on — used to decide which pieces can be bulk-published. */
export function readinessIfPublished(product: ProductEntry, override: ListingOverride | null | undefined, photos: ListingPhoto[]): Readiness {
  return readinessFor(product, { ...ownerValues(override), ownerPublish: true }, photos)
}

export function defaultAltText(product: ProductEntry, reference?: string | null) {
  return [product.data.brand, product.data.model, reference ?? product.data.reference].filter(Boolean).join(' ')
}

function sortPhotos(photos: ListingPhoto[]) {
  return [...photos].sort((a, b) => Number(b.isMain) - Number(a.isMain) || a.position - b.position)
}

function toPublicPhoto(photo: ListingPhoto): PublicPhoto {
  return { id: photo.id, src: `/api/listing-photos/${photo.id}`, alt: photo.altText, width: photo.width, height: photo.height }
}

async function loadOverlay(slugs: string[]) {
  if (slugs.length === 0) return { overrides: new Map<string, ListingOverride>(), photos: new Map<string, ListingPhoto[]>() }
  const [overrideRows, photoRows] = await Promise.all([
    db.select().from(listingOverrides).where(inArray(listingOverrides.slug, slugs)),
    db.select().from(listingPhotos).where(inArray(listingPhotos.listingSlug, slugs)).orderBy(asc(listingPhotos.position)),
  ])
  const overrides = new Map(overrideRows.map((row) => [row.slug, row]))
  const photos = new Map<string, ListingPhoto[]>()
  for (const photo of photoRows) photos.set(photo.listingSlug, [...(photos.get(photo.listingSlug) ?? []), photo])
  return { overrides, photos }
}

export async function getProductEntry(slug: string) {
  if (!SLUG_PATTERN.test(slug)) return null
  return (await cms.getEntry('products', slug)) as ProductEntry | null
}

/* ---------- Public site ---------- */

export type PublicListing = { product: ProductEntry; photos: PublicPhoto[]; buyNow: Readiness }

/** Owner edits appear publicly only once the owner turns Publish on. */
function toPublicListing(product: ProductEntry, override: ListingOverride | undefined, photos: ListingPhoto[]): PublicListing {
  const values = ownerValues(override)
  const buyNow = readinessFor(product, values, photos)
  if (!values.ownerPublish) return { product, photos: [], buyNow }
  return {
    product: mergeProduct(product, values),
    photos: sortPhotos(photos.filter(isPermittedPhoto)).map(toPublicPhoto),
    buyNow,
  }
}

export async function getPublicListing(slug: string) {
  if (!isImportedLot(slug)) return null
  const product = await getProductEntry(slug)
  if (!product || product.data.status !== 'published') return null
  const { overrides, photos } = await loadOverlay([slug])
  return toPublicListing(product, overrides.get(slug), photos.get(slug) ?? [])
}

export async function getPublicListings(allProducts: ProductEntry[]) {
  const products = allProducts.filter((product) => isImportedLot(product.slug))
  const { overrides, photos } = await loadOverlay(products.map((p) => p.slug))
  return products.map((product) => toPublicListing(product, overrides.get(product.slug), photos.get(product.slug) ?? []))
}

/** Used by checkout: returns the merged product only when the Buy-now rule passes. */
export async function getBuyableProduct(slug: string) {
  const listing = await getPublicListing(slug)
  if (!listing?.buyNow.ready) return null
  return listing.product as ProductEntry & { data: { priceAED: number } }
}

/* ---------- Admin ---------- */

export type AdminListingRow = {
  slug: string
  brand: string
  model: string
  category: string
  priceAED: number | null
  inventoryStatus: string
  statusFromContent: boolean
  condition: string | null
  photoCount: number
  permittedPhotoCount: number
  illustrativeCount: number
  ownerPublish: boolean
  readiness: Readiness
  /** Publish is off but every other Buy-now requirement is met. */
  publishReady: boolean
}

export async function getAdminListingRows(): Promise<AdminListingRow[]> {
  const products = (await cms.getEntries('products')) as ProductEntry[]
  const { overrides, photos } = await loadOverlay(products.map((p) => p.slug))
  return products
    .map((product) => {
      const values = ownerValues(overrides.get(product.slug))
      const listingPhotoRows = photos.get(product.slug) ?? []
      const merged = mergeProduct(product, values)
      const permitted = listingPhotoRows.filter(isPermittedPhoto).length
      const contentIllustrative = product.data.image ? 1 : 0
      return {
        slug: product.slug,
        brand: product.data.brand,
        model: product.data.model,
        category: product.data.category,
        priceAED: merged.data.priceAED ?? null,
        inventoryStatus: merged.data.inventoryStatus,
        statusFromContent: values.inventoryStatus === null,
        condition: merged.data.condition ?? null,
        photoCount: listingPhotoRows.length + contentIllustrative,
        permittedPhotoCount: permitted,
        illustrativeCount: listingPhotoRows.length - permitted + contentIllustrative,
        ownerPublish: values.ownerPublish,
        readiness: readinessFor(product, values, listingPhotoRows),
        publishReady: !values.ownerPublish && readinessIfPublished(product, overrides.get(product.slug), listingPhotoRows).ready,
      }
    })
    .sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model))
}

export async function getAdminListing(slug: string) {
  const product = await getProductEntry(slug)
  if (!product) return null
  const [{ overrides, photos }, audit] = await Promise.all([
    loadOverlay([slug]),
    db.select().from(listingAudit).where(eq(listingAudit.listingSlug, slug)).orderBy(desc(listingAudit.createdAt), desc(listingAudit.id)).limit(100),
  ])
  const override = overrides.get(slug)
  const values = ownerValues(override)
  const photoRows = sortPhotos(photos.get(slug) ?? [])
  return {
    product,
    values,
    version: override?.version ?? 0,
    photos: photoRows,
    readiness: readinessFor(product, values, photoRows),
    audit,
  }
}
