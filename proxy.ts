import { NextResponse, type NextRequest } from 'next/server'
import { checkAdminAuthorization } from '@/lib/admin-auth'

function unauthorized() {
  return new NextResponse('Authentication required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Chrono Luxe orders", charset="UTF-8"', 'Cache-Control': 'no-store' },
  })
}

export function proxy(request: NextRequest) {
  const result = checkAdminAuthorization(request.headers.get('authorization'))
  if (result === 'unconfigured') {
    return new NextResponse('Admin access is not configured', { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
  if (result !== 'ok') return unauthorized()

  const response = NextResponse.next()
  response.headers.set('Cache-Control', 'no-store')
  response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return response
}

export const config = {
  matcher: ['/admin', '/admin/:path*'],
}
