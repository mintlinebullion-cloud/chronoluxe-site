import { createHash, randomUUID } from 'node:crypto'
import { del, put } from '@vercel/blob'
import { and, eq, gt, sql } from 'drizzle-orm'
import sharp from 'sharp'
import { isAuctionDate } from '@/lib/auction-schedule'
import { db } from '@/lib/db'
import { sendEnquiryReceived } from '@/lib/email'
import { enquiries } from '@/lib/db/schema'
import { MAX_ENQUIRY_PHOTOS, validateEnquiry, type EnquiryFieldErrors } from '@/lib/enquiry-validation'
import { SLUG_PATTERN, getProductEntry } from '@/lib/listings'
import { verifyTurnstile } from '@/lib/turnstile'

export const maxDuration = 60

const MAX_PHOTO_BYTES = 4 * 1024 * 1024
const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp'])
const HOURLY_LIMIT = 5

function reply(body: { ok: true } | { error: string; fieldErrors?: EnquiryFieldErrors }, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

function clientIp(request: Request) {
  return request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

function clientKey(ip: string | null) {
  // Group IPv6 addresses by /64 so one household cannot rotate through addresses.
  const prefix = ip?.includes(':') ? ip.split(':').slice(0, 4).join(':') : (ip ?? 'unknown')
  return createHash('sha256').update(`chronoluxe-enquiry:${prefix}`).digest('hex')
}

export async function POST(request: Request) {
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite && fetchSite !== 'same-origin') return reply({ error: 'Forbidden' }, 403)

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return reply({ error: 'The form could not be read. If you attached photos, try fewer or smaller ones.' }, 400)
  }

  const input: Record<string, string> = {}
  for (const key of ['kind', 'name', 'email', 'phone', 'message', 'brand', 'model', 'reference', 'condition', 'expectedPrice', 'listing', 'auction']) {
    const value = form.get(key)
    input[key] = typeof value === 'string' ? value : ''
  }

  const result = validateEnquiry(input)
  if (!result.ok) return reply({ error: 'Please check the highlighted fields.', fieldErrors: result.errors }, 400)
  const enquiry = result.value

  const files = form.getAll('photos').filter((item): item is File => item instanceof File && item.size > 0)
  if (enquiry.kind !== 'consign' && files.length > 0) return reply({ error: 'Photos can only be attached to a consignment enquiry.' }, 400)
  if (files.length > MAX_ENQUIRY_PHOTOS) return reply({ error: 'Please check the highlighted fields.', fieldErrors: { photos: `Attach up to ${MAX_ENQUIRY_PHOTOS} photos.` } }, 400)
  if (files.some((file) => file.size > MAX_PHOTO_BYTES)) return reply({ error: 'Please check the highlighted fields.', fieldErrors: { photos: 'Each photo must be under 4 MB.' } }, 400)

  const ip = clientIp(request)
  const token = form.get('turnstileToken')
  if (!(await verifyTurnstile(token, ip, 'enquiry'))) {
    return reply({ error: 'The security check did not pass. Please complete it again and resend.' }, 400)
  }

  const key = clientKey(ip)
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(enquiries)
    .where(and(eq(enquiries.clientKey, key), gt(enquiries.createdAt, sql`now() - interval '1 hour'`)))
  if (count >= HOURLY_LIMIT) return reply({ error: 'Too many enquiries from this connection. Please try again later, or call us.' }, 429)

  let listingSlug: string | null = null
  if (enquiry.listing && SLUG_PATTERN.test(enquiry.listing)) {
    const product = await getProductEntry(enquiry.listing)
    if (product?.data.status === 'published') listingSlug = product.slug
  }
  const auctionDate = enquiry.auction && isAuctionDate(enquiry.auction) ? enquiry.auction : null

  const uploaded: string[] = []
  try {
    for (const file of files) {
      const input = Buffer.from(await file.arrayBuffer())
      const meta = await sharp(input, { limitInputPixels: 80_000_000 }).metadata()
      if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) throw new PhotoError('Only JPG, PNG or WebP photos are accepted.')
      const output = await sharp(input, { limitInputPixels: 80_000_000 })
        .rotate()
        .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer()
      const pathname = `enquiries/${randomUUID()}.webp`
      await put(pathname, output, { access: 'private', contentType: 'image/webp', addRandomSuffix: false, allowOverwrite: false })
      uploaded.push(pathname)
    }

    await db.insert(enquiries).values({
      kind: enquiry.kind,
      name: enquiry.name,
      email: enquiry.email,
      phone: enquiry.phone,
      message: enquiry.message,
      listingSlug,
      auctionDate,
      details: enquiry.details ?? undefined,
      photoPathnames: uploaded,
      clientKey: key,
    })
  } catch (error) {
    if (uploaded.length > 0) await del(uploaded).catch((cleanupError) => console.error('Enquiry photo cleanup failed', cleanupError))
    if (error instanceof PhotoError) return reply({ error: 'Please check the highlighted fields.', fieldErrors: { photos: error.message } }, 400)
    if (error instanceof Error && /unsupported image format|Input buffer/i.test(error.message)) {
      return reply({ error: 'Please check the highlighted fields.', fieldErrors: { photos: 'One of the files is not a readable photo.' } }, 400)
    }
    console.error('Enquiry could not be saved', error)
    return reply({ error: 'Your enquiry could not be sent. Please try again, or call us.' }, 500)
  }

  await sendEnquiryReceived({ to: enquiry.email, name: enquiry.name, kind: enquiry.kind })

  return reply({ ok: true })
}

class PhotoError extends Error {}
