import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { handleCheckoutSession, isExpectedMode } from '@/lib/orders'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) {
    console.error('Stripe webhook rejected: STRIPE_WEBHOOK_SECRET is not configured')
    return new Response('Webhook not configured', { status: 500 })
  }

  const signature = request.headers.get('stripe-signature')
  if (!signature) return new Response('Missing signature', { status: 400 })

  const body = await request.text()
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret)
  } catch {
    return new Response('Invalid signature', { status: 400 })
  }

  if (!isExpectedMode(event.livemode)) return new Response('Ignored', { status: 200 })

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        await handleCheckoutSession(event.data.object.id)
        break
      case 'checkout.session.async_payment_failed':
        await handleCheckoutSession(event.data.object.id, true)
        break
    }
  } catch (error) {
    console.error('Stripe webhook processing failed', event.id, error)
    return new Response('Processing failed', { status: 500 })
  }

  return new Response('ok', { status: 200 })
}
