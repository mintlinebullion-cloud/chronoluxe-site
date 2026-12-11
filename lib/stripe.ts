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
