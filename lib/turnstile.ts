import 'server-only'

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
export const TURNSTILE_ACTION = 'checkout'

type SiteverifyResponse = {
  success: boolean
  action?: string
  'error-codes'?: string[]
}

export async function verifyTurnstile(token: unknown, remoteIp: string | null, expectedAction: string = TURNSTILE_ACTION): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) {
    console.error(`TURNSTILE_SECRET_KEY is not set; refusing ${expectedAction}`)
    return false
  }
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) return false

  const body = new URLSearchParams({ secret, response: token })
  if (remoteIp) body.set('remoteip', remoteIp)

  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return false
    const data = (await res.json()) as SiteverifyResponse
    return data.success === true && data.action === expectedAction
  } catch (error) {
    console.error('Turnstile verification failed', error)
    return false
  }
}
