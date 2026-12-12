import 'server-only'
import type Stripe from 'stripe'
import { and, eq, gt, inArray, lt, ne, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { orders } from '@/lib/db/schema'
import { sendOrderConfirmation } from '@/lib/email'
import { stripe } from '@/lib/stripe'

export type Availability = 'available' | 'reserved' | 'sold'

const activeOrder = or(eq(orders.status, 'paid'), and(eq(orders.status, 'pending'), gt(orders.expiresAt, sql`now()`)))

export function checkoutCookieName(slug: string) {
  return `cl_checkout_${slug}`
}

export async function hasOwnActiveHold(slug: string, token: string | undefined) {
  if (!token) return false
  const [hold] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.productSlug, slug), eq(orders.attemptToken, token), eq(orders.status, 'pending'), gt(orders.expiresAt, sql`now()`)))
    .limit(1)
  return Boolean(hold)
}

export async function releaseExpiredHolds(slug: string) {
  await db
    .update(orders)
    .set({ status: 'expired', updatedAt: sql`now()` })
    .where(and(eq(orders.productSlug, slug), eq(orders.status, 'pending'), lt(orders.expiresAt, sql`now()`)))
}

export async function getAvailability(slugs: string[]): Promise<Map<string, Availability>> {
  const result = new Map<string, Availability>()
  if (slugs.length === 0) return result
  const rows = await db
    .select({ slug: orders.productSlug, status: orders.status })
    .from(orders)
    .where(and(inArray(orders.productSlug, slugs), activeOrder))
  for (const row of rows) {
    if (row.status === 'paid') result.set(row.slug, 'sold')
    else if (!result.has(row.slug)) result.set(row.slug, 'reserved')
  }
  return result
}

export async function syncOrderFromSession(session: Stripe.Checkout.Session, eventType?: string) {
  const [order] = await db.select().from(orders).where(eq(orders.stripeSessionId, session.id)).limit(1)
  if (!order) return null

  // Stripe leaves a failed delayed payment at status "complete" / "unpaid", which otherwise looks like one still in progress.
  if (eventType === 'checkout.session.async_payment_failed' && session.payment_status !== 'paid') {
    const [updated] = await db
      .update(orders)
      .set({ status: 'failed', updatedAt: sql`now()` })
      .where(and(eq(orders.id, order.id), eq(orders.status, 'pending')))
      .returning()
    return updated ?? order
  }

  const isPaid = session.status === 'complete' && session.payment_status === 'paid'
  if (isPaid) {
    const matchesOrder =
      session.amount_total === order.amountTotal &&
      session.currency === order.currency &&
      session.livemode === order.livemode &&
      session.metadata?.orderId === String(order.id)
    if (!matchesOrder) {
      console.error('Stripe session does not match stored order', { orderId: order.id, sessionId: session.id })
      return order
    }

    const shipping = session.collected_information?.shipping_details ?? null
    const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id ?? null
    let updated: typeof order | undefined
    let displacedSessionIds: string[] = []
    try {
      // A late webhook can arrive after releaseExpiredHolds marked this order expired, or after someone else
      // started an unpaid hold on the same piece. The paying customer wins: release competing unpaid holds first
      // so the one-active-order-per-product index allows this order to become paid.
      const result = await db.transaction(async (tx) => {
        const displaced = await tx
          .update(orders)
          .set({ status: 'expired', updatedAt: sql`now()` })
          .where(and(eq(orders.productSlug, order.productSlug), eq(orders.status, 'pending'), ne(orders.id, order.id)))
          .returning({ stripeSessionId: orders.stripeSessionId })
        const [paid] = await tx
          .update(orders)
          .set({
            status: 'paid',
            paidAt: sql`now()`,
            updatedAt: sql`now()`,
            paymentIntentId,
            customerEmail: session.customer_details?.email ?? null,
            customerName: session.customer_details?.name ?? null,
            customerPhone: session.customer_details?.phone ?? null,
            shippingAddress: shipping,
          })
          .where(and(eq(orders.id, order.id), inArray(orders.status, ['pending', 'expired'])))
          .returning()
        return { paid, displaced: displaced.map((row) => row.stripeSessionId) }
      })
      updated = result.paid
      displacedSessionIds = result.displaced
    } catch (error) {
      const err = error as { code?: string; cause?: { code?: string } }
      if (err?.code !== '23505' && err?.cause?.code !== '23505') throw error
    }

    for (const sessionId of displacedSessionIds) {
      if (!sessionId.startsWith('cs_')) continue
      await stripe.checkout.sessions.expire(sessionId).catch((error) => {
        console.error('Could not expire competing Stripe session; review for a double charge', { sessionId, error })
      })
    }

    // `updated` is only set by the single transition into "paid", so webhook retries do not resend the email.
    if (updated?.status === 'paid' && updated.customerEmail) {
      const { getProductEntry } = await import('@/lib/listings')
      const product = await getProductEntry(updated.productSlug).catch(() => null)
      await sendOrderConfirmation({
        to: updated.customerEmail,
        name: updated.customerName,
        orderId: updated.id,
        title: product?.title ?? updated.productSlug,
        amountMinor: updated.amountTotal,
        currency: updated.currency,
      })
    }

    const current = updated ?? (await db.select().from(orders).where(eq(orders.id, order.id)).limit(1))[0]
    if (current?.status !== 'paid') {
      console.error('PAID SESSION NOT RECORDED: piece already sold to another customer, refund required', {
        orderId: order.id,
        sessionId: session.id,
        paymentIntentId,
      })
    }
    return current
  }

  if (session.status === 'complete' && session.payment_status === 'unpaid') {
    await db
      .update(orders)
      .set({ expiresAt: sql`now() + interval '14 days'`, updatedAt: sql`now()` })
      .where(and(eq(orders.id, order.id), eq(orders.status, 'pending')))
    return order
  }

  if (session.status === 'expired') {
    const [updated] = await db
      .update(orders)
      .set({ status: 'expired', updatedAt: sql`now()` })
      .where(and(eq(orders.id, order.id), eq(orders.status, 'pending')))
      .returning()
    return updated ?? order
  }

  return order
}
