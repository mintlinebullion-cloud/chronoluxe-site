import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { del, put } from '@vercel/blob'
import { and, eq, sql } from 'drizzle-orm'
import sharp from 'sharp'
import { ADMIN_ACTOR } from '@/lib/admin-guard'
import { checkAdminAuthorization } from '@/lib/admin-auth'
import { db } from '@/lib/db'
import { listingAudit, listingOverrides, listingPhotos } from '@/lib/db/schema'
import { PERMITTED_SOURCES, isOneOf } from '@/lib/listing-rules'
import { defaultAltText, getProductEntry } from '@/lib/listings'

export const maxDuration = 60

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024
const MAX_PHOTOS_PER_LISTING = 24
const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp'])

function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (checkAdminAuthorization(request.headers.get('authorization')) !== 'ok') return fail('Unauthorized', 401)
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return fail('Forbidden', 403)

  const { slug } = await params
  const product = await getProductEntry(slug)
  if (!product) return fail('Listing not found.', 404)

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return fail('The upload could not be read. Try a smaller photo.')
  }

  const source = String(form.get('source') ?? '')
  const permissionBy = String(form.get('permissionBy') ?? '').trim()
  const evidence = String(form.get('evidence') ?? '').trim()
  const altInput = String(form.get('alt') ?? '').trim()
  const file = form.get('file')

  if (source === 'illustrative') return fail('“Illustrative” is reserved for placeholders and cannot be chosen for uploads.')
  if (!isOneOf(PERMITTED_SOURCES, source)) return fail('Choose the photo source: owner, supplier, or brand press.')
  if (permissionBy.length < 2 || permissionBy.length > 120) return fail('Enter who gave permission (2–120 characters).')
  if (evidence.length < 2 || evidence.length > 500) return fail('Enter a note or evidence reference (2–500 characters).')
  if (altInput.length > 300) return fail('Alt text must be 300 characters or fewer.')
  if (!(file instanceof File) || file.size === 0) return fail('Choose a photo.')
  if (file.size > MAX_UPLOAD_BYTES) return fail('This photo is still too large after resizing. Try a smaller original.')

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(listingPhotos).where(eq(listingPhotos.listingSlug, slug))
  if (count >= MAX_PHOTOS_PER_LISTING) return fail(`A listing can hold up to ${MAX_PHOTOS_PER_LISTING} photos.`)

  let output: { data: Buffer; info: { width: number; height: number; size: number } }
  try {
    const input = Buffer.from(await file.arrayBuffer())
    const meta = await sharp(input, { limitInputPixels: 80_000_000 }).metadata()
    if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) return fail('Only JPG, PNG, or WebP photos are accepted.')
    output = await sharp(input, { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true })
  } catch {
    return fail('This file is not a readable JPG, PNG, or WebP image.')
  }

  const [override] = await db.select({ reference: listingOverrides.reference }).from(listingOverrides).where(eq(listingOverrides.slug, slug))
  const altText = altInput || defaultAltText(product, override?.reference)
  const pathname = `listings/${slug}/${randomUUID()}.webp`

  const blob = await put(pathname, output.data, { access: 'private', contentType: 'image/webp', addRandomSuffix: false, allowOverwrite: false })

  try {
    const photo = await db.transaction(async (tx) => {
      const [{ maxPosition, hasMain }] = await tx
        .select({ maxPosition: sql<number>`coalesce(max(${listingPhotos.position}), 0)::int`, hasMain: sql<boolean>`coalesce(bool_or(${listingPhotos.isMain}), false)` })
        .from(listingPhotos)
        .where(and(eq(listingPhotos.listingSlug, slug)))
      const [row] = await tx
        .insert(listingPhotos)
        .values({
          listingSlug: slug,
          blobPathname: blob.pathname,
          source,
          permissionBy,
          evidence,
          altText,
          position: maxPosition + 1,
          isMain: !hasMain,
          width: output.info.width,
          height: output.info.height,
          bytes: output.info.size,
          createdBy: ADMIN_ACTOR,
        })
        .returning()
      await tx.insert(listingAudit).values({
        listingSlug: slug,
        actor: ADMIN_ACTOR,
        field: `photo #${row.id}`,
        oldValue: null,
        newValue: `added; source: ${source}; permission: ${permissionBy}; evidence: ${evidence}`,
      })
      return row
    })

    revalidatePath(`/admin/listings/${slug}`)
    revalidatePath('/admin/listings')
    revalidatePath(`/product/${slug}`)
    revalidatePath(`/${product.data.category}`)
    return Response.json({ id: photo.id }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    await del(blob.pathname).catch(() => undefined)
    console.error('Photo record failed:', error)
    return fail('The photo could not be saved. Nothing was stored.', 500)
  }
}
