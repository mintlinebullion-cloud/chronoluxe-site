import { findPhoto, streamPhoto } from '@/lib/photo-delivery'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const found = await findPhoto((await params).id)
    if (!found?.publiclyVisible) return new Response('Not found', { status: 404 })
    return await streamPhoto(found.photo.blobPathname, request, 'public, max-age=300, s-maxage=600, stale-while-revalidate=300')
  } catch (error) {
    console.error('Public photo delivery failed:', error)
    return new Response('Photo unavailable', { status: 500 })
  }
}
