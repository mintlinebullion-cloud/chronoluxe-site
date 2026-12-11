import { createHash, timingSafeEqual } from 'node:crypto'

const ADMIN_USER = 'admin'

export type AdminAuthResult = 'ok' | 'unconfigured' | 'unauthorized'

function digest(value: string) {
  return createHash('sha256').update(value).digest()
}

export function checkAdminAuthorization(header: string | null): AdminAuthResult {
  const password = process.env.ADMIN_PASSWORD
  if (!password || password.length < 12) return 'unconfigured'
  if (!header?.startsWith('Basic ')) return 'unauthorized'

  let decoded: string
  try {
    decoded = atob(header.slice(6))
  } catch {
    return 'unauthorized'
  }
  const separator = decoded.indexOf(':')
  if (separator < 0) return 'unauthorized'

  const userOk = timingSafeEqual(digest(decoded.slice(0, separator)), digest(ADMIN_USER))
  const passOk = timingSafeEqual(digest(decoded.slice(separator + 1)), digest(password))
  return userOk && passOk ? 'ok' : 'unauthorized'
}
