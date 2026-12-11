import 'server-only'

import { and, eq, isNull, sql } from 'drizzle-orm'
import type Stripe from 'stripe'
import { db } from '@/lib/db'
import { orders, type Order } from '@/lib/db/schema'
import { sendCustomerConfirmation, sendOwnerNotification } from '@/lib/email'
import { stripe } from '@/lib/stripe'

type OrderStatus = 'pending' | 'paid' | 'failed'

const expectLivemode = (process.env.STRIPE_SECRET_KEY ?? '').startsWith('sk_live_')

export function isExpectedMode(livemode: boolean) {
  return livemode === expectLivemode
}

async function upsertOrder(session: Stripe.Checkout.Session, status: OrderStatus) {
  const slug = session.metadata?.productSlug
  if (!slug) throw new Error(`Checkout session ${session.id} has no productSlug metadata`)
  if (session.amount_total == null || !session.currency) throw new Error(`Checkout session ${session.id} has no amount`)

  const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 1 })
  const title = lineItems.data[0]?.description ?? slug
  const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : (session.payment_intent?.id ?? null)
  const shipping = session.collected_information?.shipping_details
  const details = session.customer_details

  const values = {
    stripeSessionId: session.id,
    paymentIntentId,
    productSlug: slug,
    productTitle: title,
    amountTotal: session.amount_total,
    currency: session.currency,
    status,
    livemode: session.livemode,
    customerEmail: details?.email ?? null,
    customerName: shipping?.name ?? details?.name ?? null,
    customerPhone: details?.phone ?? null,
    shippingAddress: shipping?.address ?? details?.address ?? null,
    paidAt: status === 'paid' ? new Date() : null,
  }

  const [order] = await db
    .insert(orders)
    .values(values)
    .onConflictDoUpdate({
      target: orders.stripeSessionId,
      set: {
        paymentIntentId: values.paymentIntentId,
        customerEmail: values.customerEmail,
        customerName: values.customerName,
        customerPhone: values.customerPhone,
        shippingAddress: values.shippingAddress,
        status: sql`case when ${orders.status} = 'paid' then 'paid' else ${status} end`,
        paidAt: sql`coalesce(${orders.paidAt}, ${status === 'paid' ? sql`now()` : sql`null`})`,
        updatedAt: sql`now()`,
      },
    })
    .returning()
  return order
}

async function claimAndSend(order: Order, column: 'confirmationEmailSentAt' | 'ownerNotifiedAt', sendEmail: (o: Order) => Promise<void>) {
  const target = orders[column]
  const [claimed] = await db
    .update(orders)
    .set({ [column]: new Date() })
    .where(and(eq(orders.id, order.id), eq(orders.status, 'paid'), isNull(target)))
    .returning()
  if (!claimed) return

  try {
    await sendEmail(claimed)
  } catch (error) {
    await db.update(orders).set({ [column]: null }).where(eq(orders.id, order.id))
    throw error
  }
}

export async function handleCheckoutSession(sessionId: string, failed = false) {
  const session = await stripe.checkout.sessions.retrieve(sessionId)
  if (!isExpectedMode(session.livemode)) return

  const status: OrderStatus = failed ? 'failed' : session.payment_status === 'paid' ? 'paid' : 'pending'
  const order = await upsertOrder(session, status)

  if (order.status === 'paid') {
    await claimAndSend(order, 'confirmationEmailSentAt', sendCustomerConfirmation)
    await claimAndSend(order, 'ownerNotifiedAt', sendOwnerNotification)
  }
}
