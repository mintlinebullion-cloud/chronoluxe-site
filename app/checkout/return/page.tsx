import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckCircle2, Clock } from 'lucide-react'
import { syncOrderFromSession } from '@/lib/orders'
import { notFound } from 'next/navigation'
import { directSalesEnabled, stripe } from '@/lib/stripe'

export const metadata: Metadata = { title: 'Order status', robots: { index: false } }

function formatAED(minor: number) {
  return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(minor / 100)
}

async function loadOrder(sessionId: string | undefined) {
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    return await syncOrderFromSession(session)
  } catch {
    return null
  }
}

export default async function CheckoutReturnPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  if (!directSalesEnabled) notFound()
  const { session_id } = await searchParams
  const order = await loadOrder(session_id)
  const isPaid = order?.status === 'paid'

  return (
    <main className="site-container flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <div className="flex max-w-lg flex-col items-center gap-4">
        {isPaid ? (
          <CheckCircle2 aria-hidden="true" size={40} className="text-primary" />
        ) : (
          <Clock aria-hidden="true" size={40} className="text-muted-foreground" />
        )}
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
          {isPaid ? `Order #${order.id}` : 'Checkout'}
        </p>
        <h1 className="text-balance text-3xl font-medium tracking-[-0.03em] text-foreground sm:text-4xl">
          {isPaid ? 'Thank you — your order is confirmed.' : 'Your payment was not completed.'}
        </h1>
        {isPaid ? (
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            {order.productTitle} · {formatAED(order.amountTotal)}. A receipt has been sent to {order.customerEmail ?? 'your email'}.
            Our team will contact you to arrange delivery within Dubai.
          </p>
        ) : (
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            No payment was taken. The piece may still be available — return to the collection to try again.
          </p>
        )}
        <Link
          href="/"
          className="mt-2 inline-flex min-h-11 items-center justify-center bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Continue browsing
        </Link>
      </div>
    </main>
  )
}
