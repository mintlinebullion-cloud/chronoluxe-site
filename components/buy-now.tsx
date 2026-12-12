'use client'

import { useRef, useState, useTransition } from 'react'
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { Loader2, Lock, ShoppingBag } from 'lucide-react'
import { startCheckout } from '@/app/actions/checkout'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY as string)
const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

export function BuyNow({ slug, priceLabel }: { slug: string; priceLabel: string }) {
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const turnstileRef = useRef<TurnstileInstance>(null)

  function handleBuy() {
    if (!turnstileToken) return
    const token = turnstileToken
    setError(null)
    startTransition(async () => {
      const result = await startCheckout(slug, token)
      if ('error' in result) {
        setError(result.error)
        setTurnstileToken(null)
        turnstileRef.current?.reset()
      } else {
        setClientSecret(result.clientSecret)
      }
    })
  }

  if (clientSecret) {
    return (
      <section aria-label="Secure checkout" className="mt-2 flex flex-col gap-3">
        <p className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <Lock aria-hidden="true" size={14} /> This piece is held for you for 30 minutes while you pay.
        </p>
        <div className="overflow-hidden border border-border bg-card">
          <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret }}>
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        </div>
      </section>
    )
  }

  if (!turnstileSiteKey) {
    return (
      <p role="status" className="mt-2 text-sm text-muted-foreground">
        Online checkout is temporarily unavailable. Please contact us to purchase this piece.
      </p>
    )
  }

  const waitingForCheck = !turnstileToken && !isPending

  return (
    <div className="mt-2 flex flex-col gap-3">
      <Turnstile
        ref={turnstileRef}
        siteKey={turnstileSiteKey}
        options={{ action: 'checkout', theme: 'auto', size: 'flexible' }}
        onSuccess={setTurnstileToken}
        onExpire={() => setTurnstileToken(null)}
        onError={() => {
          setTurnstileToken(null)
          setError('The security check could not load. Please refresh the page and try again.')
        }}
      />
      <button
        type="button"
        onClick={handleBuy}
        disabled={isPending || !turnstileToken}
        aria-describedby={waitingForCheck ? `turnstile-hint-${slug}` : undefined}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-70 sm:w-auto"
      >
        {isPending ? <Loader2 aria-hidden="true" size={16} className="animate-spin" /> : <ShoppingBag aria-hidden="true" size={16} />}
        {isPending ? 'Preparing secure checkout…' : `Buy now · ${priceLabel}`}
      </button>
      {waitingForCheck && (
        <p id={`turnstile-hint-${slug}`} className="text-xs text-muted-foreground">
          Complete the security check above to continue.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
