'use server'

import { revalidatePath } from 'next/cache'
import { del } from '@vercel/blob'
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm'
import { requireAdmin } from '@/lib/admin-guard'
import { cms, type ProductEntry } from '@/lib/cms'
import { db } from '@/lib/db'
import { listingAudit, listingOverrides, listingPhotos, type ListingPhoto } from '@/lib/db/schema'
import { CONDITIONS, INVENTORY_STATUSES, isOneOf } from '@/lib/listing-rules'
import { SLUG_PATTERN, getProductEntry, ownerValues, readinessIfPublished, type OwnerValues } from '@/lib/listings'

const FIELDS = ['priceAED', 'inventoryStatus', 'condition', 'authenticityDetails', 'reference', 'ownerPublish'] as const
type Field = (typeof FIELDS)[number]

export type FieldChange = { field: Field; oldValue: string | null; newValue: string | null }
export type SaveState = {
  status: 'idle' | 'saved' | 'unchanged' | 'error'
  message?: string
  errors?: Partial<Record<Field, string>>
  changes?: FieldChange[]
  values?: Record<Exclude<Field, 'ownerPublish'>, string> & { ownerPublish: boolean }
}

const PRICE_PATTERN = /^\d{1,10}(\.\d{1,2})?$/

function formatValue(field: Field, values: OwnerValues): string | null {
  const value = values[field]
  if (value === null) return null
  if (field === 'priceAED') return (value as number).toFixed(2)
  if (field === 'ownerPublish') return value ? 'on' : 'off'
  return String(value)
}

function revalidateListing(slug: string, category: string) {
  revalidatePath('/admin/listings')
  revalidatePath(`/admin/listings/${slug}`)
  revalidatePath(`/product/${slug}`)
  revalidatePath(`/${category}`)
}

export async function saveListing(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const actor = await requireAdmin()
  const slug = String(formData.get('slug') ?? '')
  const product = await getProductEntry(slug)
  if (!product) return { status: 'error', message: 'This listing no longer exists.' }

  const text = (name: string) => String(formData.get(name) ?? '').trim()
  const raw = {
    priceAED: text('priceAED'),
    inventoryStatus: text('inventoryStatus'),
    condition: text('condition'),
    authenticityDetails: text('authenticityDetails'),
    reference: text('reference'),
    ownerPublish: formData.get('ownerPublish') === 'on',
  }
  const errors: SaveState['errors'] = {}

  if (raw.priceAED && !PRICE_PATTERN.test(raw.priceAED)) {
    errors.priceAED = 'Enter digits only, for example 45000 or 45000.50. No commas, currency, or minus sign.'
  }
  if (raw.inventoryStatus && !isOneOf(INVENTORY_STATUSES, raw.inventoryStatus)) {
    errors.inventoryStatus = 'Choose available, reserved, or sold.'
  }
  if (raw.condition && !isOneOf(CONDITIONS, raw.condition)) {
    errors.condition = 'Choose new, pre-owned, or vintage.'
  }
  if (raw.authenticityDetails.length > 2000) errors.authenticityDetails = 'Keep this under 2,000 characters.'
  if (raw.reference.length > 80) errors.reference = 'Keep the reference under 80 characters.'

  const expectedVersion = Number(formData.get('version'))
  if (!Number.isInteger(expectedVersion) || expectedVersion < 0) return { status: 'error', message: 'Reload the page and try again.', values: raw }
  if (Object.keys(errors).length > 0) return { status: 'error', message: 'Nothing was saved. Fix the highlighted fields.', errors, values: raw }

  const next: OwnerValues = {
    priceAED: raw.priceAED ? Number(raw.priceAED) : null,
    inventoryStatus: raw.inventoryStatus || null,
    condition: raw.condition || null,
    authenticityDetails: raw.authenticityDetails || null,
    reference: raw.reference || null,
    ownerPublish: raw.ownerPublish,
  }

  const result = await db.transaction(async (tx) => {
    const [current] = await tx.select().from(listingOverrides).where(eq(listingOverrides.slug, slug)).for('update')
    if ((current?.version ?? 0) !== expectedVersion) return { conflict: true as const }

    const before = ownerValues(current)
    const changes: FieldChange[] = FIELDS.map((field) => ({
      field,
      oldValue: formatValue(field, before),
      newValue: formatValue(field, next),
    })).filter((change) => change.oldValue !== change.newValue)
    if (changes.length === 0) return { changes }

    const row = {
      priceAED: next.priceAED === null ? null : next.priceAED.toFixed(2),
      inventoryStatus: next.inventoryStatus,
      condition: next.condition,
      authenticityDetails: next.authenticityDetails,
      reference: next.reference,
      ownerPublish: next.ownerPublish,
      updatedBy: actor,
    }
    await tx
      .insert(listingOverrides)
      .values({ slug, ...row })
      .onConflictDoUpdate({ target: listingOverrides.slug, set: { ...row, version: sql`${listingOverrides.version} + 1`, updatedAt: new Date() } })
    await tx.insert(listingAudit).values(changes.map((c) => ({ listingSlug: slug, actor, field: c.field, oldValue: c.oldValue, newValue: c.newValue })))
    return { changes }
  })

  if ('conflict' in result) {
    return { status: 'error', message: 'This listing was changed in another tab. Reload the page, then save again.', values: raw }
  }
  if (result.changes.length === 0) return { status: 'unchanged', message: 'No changes to save.' }

  revalidateListing(slug, product.data.category)
  return { status: 'saved', message: `Saved ${result.changes.length} ${result.changes.length === 1 ? 'change' : 'changes'}.`, changes: result.changes }
}

/* ---------- Bulk publish ---------- */

export type BulkPublishResult = { ok: boolean; message: string; published: number; skipped: number }

const MAX_BULK = 500

export async function bulkPublishListings(slugs: unknown): Promise<BulkPublishResult> {
  const actor = await requireAdmin()
  if (!Array.isArray(slugs) || slugs.length === 0 || slugs.length > MAX_BULK) {
    return { ok: false, message: `Select between 1 and ${MAX_BULK} listings.`, published: 0, skipped: 0 }
  }
  const requested = [...new Set(slugs)]
  if (!requested.every((slug): slug is string => typeof slug === 'string' && SLUG_PATTERN.test(slug))) {
    return { ok: false, message: 'Reload the page and try again.', published: 0, skipped: 0 }
  }

  const products = new Map(((await cms.getEntries('products')) as ProductEntry[]).map((p) => [p.slug, p]))
  const known = requested.filter((slug) => products.has(slug))

  const published = await db.transaction(async (tx) => {
    if (known.length === 0) return [] as string[]
    const overrideRows = await tx.select().from(listingOverrides).where(inArray(listingOverrides.slug, known)).for('update')
    const photoRows = await tx.select().from(listingPhotos).where(inArray(listingPhotos.listingSlug, known))
    const overrides = new Map(overrideRows.map((row) => [row.slug, row]))

    const toPublish = known.filter((slug) => {
      const override = overrides.get(slug)
      if (override?.ownerPublish) return false
      const photos = photoRows.filter((p) => p.listingSlug === slug)
      return readinessIfPublished(products.get(slug)!, override, photos).ready
    })
    if (toPublish.length === 0) return []

    await tx
      .insert(listingOverrides)
      .values(toPublish.map((slug) => ({ slug, ownerPublish: true, updatedBy: actor })))
      .onConflictDoUpdate({
        target: listingOverrides.slug,
        set: { ownerPublish: true, updatedBy: actor, version: sql`${listingOverrides.version} + 1`, updatedAt: new Date() },
      })
    await tx.insert(listingAudit).values(
      toPublish.map((slug) => ({ listingSlug: slug, actor, field: 'ownerPublish', oldValue: 'off', newValue: 'on (bulk)' })),
    )
    return toPublish
  })

  for (const slug of published) revalidateListing(slug, products.get(slug)!.data.category)
  revalidatePath('/')

  const skipped = requested.length - published.length
  if (published.length === 0) {
    return { ok: false, message: 'Nothing was published. The selected pieces are already live or no longer meet every requirement.', published: 0, skipped }
  }
  return {
    ok: true,
    message: `Published ${published.length} ${published.length === 1 ? 'piece' : 'pieces'}.${skipped > 0 ? ` Skipped ${skipped} that were already live or not ready.` : ''}`,
    published: published.length,
    skipped,
  }
}

/* ---------- Photos ---------- */

export type PhotoActionResult = { ok: boolean; message?: string }

async function loadPhoto(photoId: unknown) {
  if (typeof photoId !== 'number' || !Number.isInteger(photoId) || photoId <= 0) return null
  const [photo] = await db.select().from(listingPhotos).where(eq(listingPhotos.id, photoId))
  if (!photo) return null
  const product = await getProductEntry(photo.listingSlug)
  return product ? { photo, product } : null
}

async function audit(slug: string, actor: string, field: string, oldValue: string | null, newValue: string | null) {
  await db.insert(listingAudit).values({ listingSlug: slug, actor, field, oldValue, newValue })
}

export async function updatePhotoAlt(photoId: number, altText: string): Promise<PhotoActionResult> {
  const actor = await requireAdmin()
  const found = await loadPhoto(photoId)
  if (!found) return { ok: false, message: 'Photo not found.' }
  const alt = typeof altText === 'string' ? altText.trim() : ''
  if (alt.length < 1 || alt.length > 300) return { ok: false, message: 'Alt text must be 1–300 characters.' }
  if (alt === found.photo.altText) return { ok: true, message: 'No change.' }

  await db.update(listingPhotos).set({ altText: alt }).where(eq(listingPhotos.id, photoId))
  await audit(found.photo.listingSlug, actor, `photo #${photoId} alt text`, found.photo.altText, alt)
  revalidateListing(found.photo.listingSlug, found.product.data.category)
  return { ok: true, message: 'Alt text saved.' }
}

export async function setMainPhoto(photoId: number): Promise<PhotoActionResult> {
  const actor = await requireAdmin()
  const found = await loadPhoto(photoId)
  if (!found) return { ok: false, message: 'Photo not found.' }
  if (found.photo.isMain) return { ok: true }

  const slug = found.photo.listingSlug
  const previous = await db.transaction(async (tx) => {
    const [old] = await tx.select({ id: listingPhotos.id }).from(listingPhotos).where(and(eq(listingPhotos.listingSlug, slug), eq(listingPhotos.isMain, true)))
    await tx.update(listingPhotos).set({ isMain: false }).where(eq(listingPhotos.listingSlug, slug))
    await tx.update(listingPhotos).set({ isMain: true }).where(eq(listingPhotos.id, photoId))
    return old?.id ?? null
  })
  await audit(slug, actor, 'main photo', previous ? `#${previous}` : null, `#${photoId}`)
  revalidateListing(slug, found.product.data.category)
  return { ok: true }
}

export async function movePhoto(photoId: number, direction: 'up' | 'down'): Promise<PhotoActionResult> {
  const actor = await requireAdmin()
  if (direction !== 'up' && direction !== 'down') return { ok: false, message: 'Invalid direction.' }
  const found = await loadPhoto(photoId)
  if (!found) return { ok: false, message: 'Photo not found.' }
  if (found.photo.isMain) return { ok: false, message: 'The main photo is always shown first.' }

  const slug = found.photo.listingSlug
  const others = await db
    .select()
    .from(listingPhotos)
    .where(and(eq(listingPhotos.listingSlug, slug), eq(listingPhotos.isMain, false)))
    .orderBy(asc(listingPhotos.position), asc(listingPhotos.id))
  const index = others.findIndex((p) => p.id === photoId)
  const swapWith: ListingPhoto | undefined = others[direction === 'up' ? index - 1 : index + 1]
  if (!swapWith) return { ok: true }

  const order = others.map((p) => p.id)
  order[index] = swapWith.id
  order[direction === 'up' ? index - 1 : index + 1] = photoId
  await db.transaction(async (tx) => {
    for (const [position, id] of order.entries()) {
      await tx.update(listingPhotos).set({ position: position + 1 }).where(eq(listingPhotos.id, id))
    }
  })
  await audit(slug, actor, `photo #${photoId} order`, `${index + 2}`, `${order.indexOf(photoId) + 2}`)
  revalidateListing(slug, found.product.data.category)
  return { ok: true }
}

export async function deletePhoto(photoId: number): Promise<PhotoActionResult> {
  const actor = await requireAdmin()
  const found = await loadPhoto(photoId)
  if (!found) return { ok: false, message: 'Photo not found.' }
  const { photo } = found

  await db.transaction(async (tx) => {
    await tx.delete(listingPhotos).where(eq(listingPhotos.id, photoId))
    if (photo.isMain) {
      const [next] = await tx
        .select({ id: listingPhotos.id })
        .from(listingPhotos)
        .where(and(eq(listingPhotos.listingSlug, photo.listingSlug), ne(listingPhotos.id, photoId)))
        .orderBy(asc(listingPhotos.position))
        .limit(1)
      if (next) await tx.update(listingPhotos).set({ isMain: true }).where(eq(listingPhotos.id, next.id))
    }
  })
  await audit(photo.listingSlug, actor, `photo #${photoId}`, `${photo.source}; permission: ${photo.permissionBy ?? '-'}; evidence: ${photo.evidence ?? '-'}`, 'deleted')

  try {
    await del(photo.blobPathname)
  } catch (error) {
    console.error('Blob delete failed for', photo.blobPathname, error)
  }
  revalidateListing(photo.listingSlug, found.product.data.category)
  return { ok: true }
}
