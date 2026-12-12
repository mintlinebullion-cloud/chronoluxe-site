import 'server-only'

import { headers } from 'next/headers'
import { checkAdminAuthorization } from '@/lib/admin-auth'

export const ADMIN_ACTOR = 'owner (admin login)'

export async function isAdminRequest() {
  const requestHeaders = await headers()
  return checkAdminAuthorization(requestHeaders.get('authorization')) === 'ok'
}

/** Re-checks the Basic credentials inside every admin action, in addition to proxy.ts. */
export async function requireAdmin() {
  if (!(await isAdminRequest())) throw new Error('Unauthorized')
  return ADMIN_ACTOR
}
