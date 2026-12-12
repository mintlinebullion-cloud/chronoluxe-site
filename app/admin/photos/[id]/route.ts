import { checkAdminAuthorization } from '@/lib/admin-auth'
import { findPhoto, streamPhoto } from '@/lib/photo-delivery'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (checkAdminAuthorization(request.headers.get('authorization')) !== 'ok') return new Response('Not found', { status: 404 })
  try {
    const found = await findPhoto((await params).id)
    if (!found) return new Response('Not found', { status: 404 })
    return await streamPhoto(found.photo.blobPathname, request, 'private, no-cache')
  } catch (error) {
    console.error('Admin photo delivery failed:', error)
    return new Response('Photo unavailable', { status: 500 })
  }
}
