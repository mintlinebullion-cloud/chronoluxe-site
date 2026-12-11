'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import { CheckCircle2, ShoppingBag, X } from 'lucide-react'
import { startCheckoutSession } from '@/app/actions/checkout'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY as string)

export function BuyNow({ slug, priceLabel, onRequest }: { slug: string; priceLabel: string; onRequest: boolean }) {
  const [open, setOpen] = useState(false)
  const [complete, setComplete] = useState(false)
  const fetchClientSecret = useCallback(() => startCheckoutSession(slug), [slug])

  if (complete) {
    return (
      <div role="status" className="flex items-start gap-3 border border-border bg-muted p-5 text-sm leading-relaxed text-foreground">
        <CheckCircle2 aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-accent" />
        <p>Thank you. Your payment was received and a receipt has been emailed to you. Our team will contact you to confirm {onRequest ? 'sourcing and ' : ''}insured delivery within the UAE.</p>
      </div>
    )
  }

  if (!open) {
    return (
      <div className="flex flex-col gap-3">
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-12 items-center justify-center gap-2 bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <ShoppingBag aria-hidden="true" size={16} /> Buy now · {priceLabel}
        </button>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Secure payment by Stripe.{' '}
          <Link href="/shipping" className="underline underline-offset-4 hover:text-foreground">Delivery within the UAE only</Link>.{' '}
          <Link href="/returns" className="underline underline-offset-4 hover:text-foreground">7-day returns on unworn pieces</Link>.
          {onRequest && ' This model is sourced after purchase; if we cannot deliver it as described, you receive a full refund.'}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">Checkout</p>
        <button type="button" onClick={() => setOpen(false)} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <X aria-hidden="true" size={15} /> Close
        </button>
      </div>
      <div id="checkout" className="overflow-hidden rounded-sm bg-card">
        <EmbeddedCheckoutProvider stripe={stripePromise} options={{ fetchClientSecret, onComplete: () => setComplete(true) }}>
          <EmbeddedCheckout />
        </EmbeddedCheckoutProvider>
      </div>
    </div>
  )
}
