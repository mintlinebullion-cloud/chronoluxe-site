import { eq } from 'drizzle-orm'
import { checkAdminAuthorization } from '@/lib/admin-auth'
import { db } from '@/lib/db'
import { enquiries } from '@/lib/db/schema'
import { streamPhoto } from '@/lib/photo-delivery'

export async function GET(request: Request, { params }: { params: Promise<{ id: string; index: string }> }) {
  if (checkAdminAuthorization(request.headers.get('authorization')) !== 'ok') return new Response('Unauthorized', { status: 401 })
  const { id, index } = await params
  if (!/^\d{1,9}$/.test(id) || !/^\d{1,2}$/.test(index)) return new Response('Not found', { status: 404 })

  const [row] = await db.select({ photos: enquiries.photoPathnames }).from(enquiries).where(eq(enquiries.id, Number(id)))
  const pathname = row?.photos[Number(index)]
  if (!pathname) return new Response('Not found', { status: 404 })

  return streamPhoto(pathname, request, 'private, no-store')
}
