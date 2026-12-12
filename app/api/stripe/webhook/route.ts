import type Stripe from 'stripe'
import { syncOrderFromSession } from '@/lib/orders'
import { stripe, stripeLivemode } from '@/lib/stripe'

const HANDLED_EVENTS = new Set([
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'checkout.session.async_payment_failed',
  'checkout.session.expired',
])

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) return new Response('Webhook not configured', { status: 500 })

  const signature = request.headers.get('stripe-signature')
  if (!signature) return new Response('Missing signature', { status: 400 })

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret)
  } catch {
    return new Response('Invalid signature', { status: 400 })
  }

  if (event.livemode !== stripeLivemode) return new Response('Environment mismatch', { status: 400 })

  if (HANDLED_EVENTS.has(event.type)) {
    const eventSession = event.data.object as Stripe.Checkout.Session
    const session = await stripe.checkout.sessions.retrieve(eventSession.id)
    await syncOrderFromSession(session, event.type)
  }

  return Response.json({ received: true })
}
