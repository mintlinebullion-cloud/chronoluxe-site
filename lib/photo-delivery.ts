import 'server-only'

import { get } from '@vercel/blob'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { listingPhotos } from '@/lib/db/schema'
import { isPermittedPhoto } from '@/lib/listing-rules'
import { isPublicImportedLotSlug } from '@/lib/public-lots'

export async function findPhoto(rawId: string) {
  if (!/^\d{1,9}$/.test(rawId)) return null
  const [photo] = await db.select().from(listingPhotos).where(eq(listingPhotos.id, Number(rawId)))
  if (!photo) return null
  const publiclyVisible =
    photo.source === 'owner' && isPermittedPhoto(photo) && (await isPublicImportedLotSlug(photo.listingSlug))
  return { photo, publiclyVisible }
}

/** Streams a private Blob photo. The pathname always comes from the database, never the request. */
export async function streamPhoto(pathname: string, request: Request, cacheControl: string) {
  const result = await get(pathname, { access: 'private', ifNoneMatch: request.headers.get('if-none-match') ?? undefined })
  if (!result) return new Response('Not found', { status: 404 })
  if (result.statusCode === 304) {
    return new Response(null, { status: 304, headers: { ETag: result.blob.etag, 'Cache-Control': cacheControl } })
  }
  return new Response(result.stream, {
    headers: {
      'Content-Type': 'image/webp',
      'X-Content-Type-Options': 'nosniff',
      ETag: result.blob.etag,
      'Cache-Control': cacheControl,
    },
  })
}
