'use server'

import { createHash, randomUUID } from 'node:crypto'
import { and, count, eq, gt, sql } from 'drizzle-orm'
import { cookies, headers } from 'next/headers'
import { getPublicListing } from '@/lib/listings'
import { db } from '@/lib/db'
import { orders } from '@/lib/db/schema'
import { checkoutCookieName, releaseExpiredHolds, syncOrderFromSession } from '@/lib/orders'
import { checkoutDisabledReason, stripe, stripeLivemode } from '@/lib/stripe'
import { verifyTurnstile } from '@/lib/turnstile'

type CheckoutResult = { clientSecret: string } | { error: string }

const HOLD_MINUTES = 30
const SLUG_PATTERN = /^[a-z0-9-]{1,120}$/
const UNAVAILABLE = 'This piece is currently reserved or sold. Please contact us about similar items.'
const MAX_ACTIVE_HOLDS_PER_CLIENT = 2
const MAX_ATTEMPTS_PER_CLIENT_PER_HOUR = 6
const TOO_MANY = 'You already have pieces reserved. Please finish or wait for those checkouts to expire, or contact us.'
const MAX_ACTIVE_HOLDS_STORE_WIDE = 20
const STORE_BUSY = 'Checkout is busy right now. Please try again in a few minutes or contact us to reserve this piece.'

// Group addresses by network (IPv4 /24, IPv6 /64) so rotating through nearby proxy addresses shares one limit.
function networkPrefix(ip: string) {
  if (ip.includes(':')) {
    const [head, tail = ''] = ip.split('::')
    const headParts = head ? head.split(':') : []
    const tailParts = tail ? tail.split(':') : []
    const fill = ip.includes('::') ? Array(Math.max(0, 8 - headParts.length - tailParts.length)).fill('0') : []
    return [...headParts, ...fill, ...tailParts].slice(0, 4).join(':').toLowerCase()
  }
  return ip.split('.').slice(0, 3).join('.')
}

async function getClientKey() {
  const requestHeaders = await headers()
  const ip =
    requestHeaders.get('x-real-ip') ??
    requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  return createHash('sha256').update(`chronoluxe-checkout:${networkPrefix(ip)}`).digest('hex')
}

async function storeIsOverLimit() {
  const [active] = await db
    .select({ n: count() })
    .from(orders)
    .where(and(eq(orders.status, 'pending'), gt(orders.expiresAt, sql`now()`)))
  return active.n >= MAX_ACTIVE_HOLDS_STORE_WIDE
}

async function clientIsOverLimit(clientKey: string) {
  const [active] = await db
    .select({ n: count() })
    .from(orders)
    .where(and(eq(orders.clientKey, clientKey), eq(orders.status, 'pending'), gt(orders.expiresAt, sql`now()`)))
  if (active.n >= MAX_ACTIVE_HOLDS_PER_CLIENT) return true

  const [recent] = await db
    .select({ n: count() })
    .from(orders)
    .where(and(eq(orders.clientKey, clientKey), gt(orders.createdAt, sql`now() - interval '1 hour'`)))
  return recent.n >= MAX_ATTEMPTS_PER_CLIENT_PER_HOUR
}

const cookieName = checkoutCookieName

async function getOrigin() {
  if (process.env.NODE_ENV === 'production') {
    const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL
    if (host) return `https://${host}`
  }
  const requestHeaders = await headers()
  const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host')
  const proto = requestHeaders.get('x-forwarded-proto') ?? 'https'
  return `${proto}://${host}`
}

function isUniqueViolation(error: unknown) {
  const err = error as { code?: string; cause?: { code?: string } }
  return err?.code === '23505' || err?.cause?.code === '23505'
}

async function resumeExistingAttempt(slug: string, token: string, amount: number): Promise<CheckoutResult | null> {
  const [existing] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.productSlug, slug), eq(orders.attemptToken, token), eq(orders.status, 'pending'), gt(orders.expiresAt, sql`now()`)))
    .limit(1)
  if (!existing || !existing.stripeSessionId.startsWith('cs_')) return null

  const session = await stripe.checkout.sessions.retrieve(existing.stripeSessionId)
  if (session.status === 'open' && session.client_secret && existing.amountTotal === amount) {
    return { clientSecret: session.client_secret }
  }
  const synced = await syncOrderFromSession(session)
  if (synced?.status === 'paid') return { error: UNAVAILABLE }
  if (session.status === 'open') await stripe.checkout.sessions.expire(session.id)
  await db.update(orders).set({ status: 'expired', updatedAt: sql`now()` }).where(and(eq(orders.id, existing.id), eq(orders.status, 'pending')))
  return null
}

async function getClientIp() {
  const requestHeaders = await headers()
  return requestHeaders.get('x-real-ip') ?? requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export async function startCheckout(slug: unknown, turnstileToken: unknown): Promise<CheckoutResult> {
  if (checkoutDisabledReason) return { error: checkoutDisabledReason }
  if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug)) return { error: 'This item could not be found.' }
  if (!(await verifyTurnstile(turnstileToken, await getClientIp()))) {
    return { error: 'We could not verify your browser. Please complete the check and try again.' }
  }

  const product = (await getPublicListing(slug))?.product
  if (!product) return { error: 'This item could not be found.' }
  if (product.data.inventoryStatus !== 'available') return { error: UNAVAILABLE }

  const amount = Math.round(product.data.priceAED * 100)
  if (!Number.isInteger(amount) || amount <= 0) return { error: 'This item is not available for online purchase.' }

  try {
    await releaseExpiredHolds(slug)

    const cookieStore = await cookies()
    const existingToken = cookieStore.get(cookieName(slug))?.value
    if (existingToken) {
      const resumed = await resumeExistingAttempt(slug, existingToken, amount)
      if (resumed) return resumed
    }

    const clientKey = await getClientKey()
    if (await clientIsOverLimit(clientKey)) return { error: TOO_MANY }
    if (await storeIsOverLimit()) return { error: STORE_BUSY }

    const token = randomUUID()
    let orderId: number
    try {
      const [created] = await db
        .insert(orders)
        .values({
          stripeSessionId: `reserving:${token}`,
          productSlug: slug,
          productTitle: `${product.data.brand} ${product.title}`,
          amountTotal: amount,
          currency: 'aed',
          status: 'pending',
          livemode: stripeLivemode,
          attemptToken: token,
          clientKey,
          expiresAt: sql`now() + interval '${sql.raw(String(HOLD_MINUTES + 1))} minutes'`,
        })
        .returning({ id: orders.id })
      orderId = created.id
    } catch (error) {
      if (isUniqueViolation(error)) return { error: UNAVAILABLE }
      throw error
    }

    try {
      const origin = await getOrigin()
      const session = await stripe.checkout.sessions.create(
        {
          ui_mode: 'embedded_page',
          mode: 'payment',
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: 'aed',
                unit_amount: amount,
                product_data: {
                  name: `${product.data.brand} ${product.title}`,
                  description: `Model ${product.data.model} · ${product.data.condition}`,
                },
              },
            },
          ],
          shipping_address_collection: { allowed_countries: ['AE'] },
          phone_number_collection: { enabled: true },
          expires_at: Math.floor(Date.now() / 1000) + HOLD_MINUTES * 60,
          return_url: `${origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
          metadata: { orderId: String(orderId), productSlug: slug },
          payment_intent_data: { metadata: { orderId: String(orderId), productSlug: slug } },
        },
        { idempotencyKey: `chronoluxe-order-${orderId}` },
      )

      await db.update(orders).set({ stripeSessionId: session.id, updatedAt: sql`now()` }).where(eq(orders.id, orderId))

      cookieStore.set(cookieName(slug), token, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        path: '/',
        maxAge: (HOLD_MINUTES + 1) * 60,
      })

      if (!session.client_secret) throw new Error('Stripe did not return a client secret')
      return { clientSecret: session.client_secret }
    } catch (error) {
      await db.update(orders).set({ status: 'failed', updatedAt: sql`now()` }).where(eq(orders.id, orderId))
      throw error
    }
  } catch (error) {
    console.error('Checkout could not start', error)
    return { error: 'Checkout could not be started. Please try again or contact us.' }
  }
}
