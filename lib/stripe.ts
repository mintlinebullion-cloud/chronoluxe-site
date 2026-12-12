import 'server-only'

import Stripe from 'stripe'

let client: Stripe | undefined

function getStripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY
    if (!key) {
      throw new Error('STRIPE_SECRET_KEY is not configured for this environment')
    }
    client = new Stripe(key)
  }
  return client
}

// Created on first use so builds and environments without Stripe keys (e.g. Preview)
// can still compile; any payment call there fails closed.
export const stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    const instance = getStripe()
    const value = Reflect.get(instance, prop, instance)
    return typeof value === 'function' ? value.bind(instance) : value
  },
})

export const stripeLivemode = (process.env.STRIPE_SECRET_KEY ?? '').startsWith('sk_live_')

const publishableIsLive = (process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '').startsWith('pk_live_')

/** Only the production deployment may take real payments. Previews and local dev must use test keys. */
export const isProductionDeployment = process.env.VERCEL_ENV === 'production'

/**
 * Pieces are sold through auctions and private enquiries only. Direct "Buy now" checkout stays
 * off on every deployment until this flag is deliberately changed in code.
 */
export const directSalesEnabled = false

/**
 * Fails closed: checkout is off when direct sales are disabled, and previews never create live
 * Checkout Sessions.
 */
export const checkoutDisabledReason: string | null = !directSalesEnabled
  ? 'This piece is offered at auction. Send an enquiry to register your interest.'
  : !isProductionDeployment && (stripeLivemode || publishableIsLive)
    ? 'Online payment is switched off on this preview. Please enquire to reserve this piece.'
    : null
