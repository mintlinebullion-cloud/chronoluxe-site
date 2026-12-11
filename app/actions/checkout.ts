'use server'

import { stripe } from '@/lib/stripe'
import { getPurchasableProduct } from '@/lib/cms'

const SLUG_PATTERN = /^[a-z0-9-]{1,120}$/

export async function startCheckoutSession(slug: string) {
  if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug)) {
    throw new Error('Invalid product.')
  }

  const product = await getPurchasableProduct(slug)
  if (!product) {
    throw new Error('This item is not available for online purchase.')
  }

  const unitAmount = Math.round(product.data.priceAED * 100)

  const session = await stripe.checkout.sessions.create({
    ui_mode: 'embedded_page',
    redirect_on_completion: 'never',
    mode: 'payment',
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'aed',
          unit_amount: unitAmount,
          product_data: {
            name: product.title,
            description: [product.data.brand, product.data.reference && `Ref. ${product.data.reference}`].filter(Boolean).join(' · '),
          },
        },
      },
    ],
    shipping_address_collection: { allowed_countries: ['AE'] },
    phone_number_collection: { enabled: true },
    metadata: { productSlug: product.slug, inventoryStatus: product.data.inventoryStatus },
    payment_intent_data: { metadata: { productSlug: product.slug } },
  })

  if (!session.client_secret) {
    throw new Error('Could not start checkout.')
  }
  return session.client_secret
}
