import type { Metadata } from 'next'
import { connection } from 'next/server'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { checkAdminAuthorization } from '@/lib/admin-auth'
import { desc } from 'drizzle-orm'
import { db } from '@/lib/db'
import { orders, type Order } from '@/lib/db/schema'

function formatAmount(order: Pick<Order, 'amountTotal' | 'currency'>) {
  return new Intl.NumberFormat('en-AE', { style: 'currency', currency: order.currency.toUpperCase() }).format(
    order.amountTotal / 100,
  )
}

export const metadata: Metadata = {
  title: 'Orders | Chrono Luxe',
  robots: { index: false, follow: false },
}

const statusStyles: Record<string, string> = {
  paid: 'bg-primary text-primary-foreground',
  pending: 'bg-muted text-foreground',
  failed: 'bg-destructive text-destructive-foreground',
}

function formatDate(date: Date | null) {
  if (!date) return '-'
  return new Intl.DateTimeFormat('en-AE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' }).format(date)
}

function addressText(order: Order) {
  const a = (order.shippingAddress ?? {}) as Record<string, string | null>
  return [a.line1, a.line2, a.city, a.state, a.country].filter(Boolean).join(', ') || '-'
}

export default async function OrdersPage() {
  await connection()
  const requestHeaders = await headers()
  if (checkAdminAuthorization(requestHeaders.get('authorization')) !== 'ok') notFound()

  const rows = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(200)
  const paid = rows.filter((o) => o.status === 'paid' && o.livemode)

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-10">
      <header className="flex flex-col gap-2 border-b border-border pb-6">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Chrono Luxe · Admin</p>
        <h1 className="text-2xl font-medium text-foreground">Orders</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {paid.length} paid live {paid.length === 1 ? 'order' : 'orders'}. Showing the latest {rows.length}. Refunds and payouts are managed in the Stripe dashboard.
        </p>
      </header>

      {rows.length === 0 ? (
        <p className="border border-border bg-card p-6 text-sm text-muted-foreground">No orders yet. Paid orders appear here automatically after Stripe confirms the payment.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((order) => (
            <li key={order.id} className="flex flex-col gap-4 border border-border bg-card p-5 md:flex-row md:items-start md:justify-between">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm text-foreground">CL-{String(order.id).padStart(5, '0')}</span>
                  <span className={`px-2 py-0.5 text-xs capitalize ${statusStyles[order.status] ?? 'bg-muted text-foreground'}`}>{order.status}</span>
                  {!order.livemode && <span className="border border-border px-2 py-0.5 text-xs text-muted-foreground">Test</span>}
                </div>
                <p className="text-pretty font-medium text-foreground">{order.productTitle}</p>
                <p className="text-sm text-muted-foreground">{formatDate(order.paidAt ?? order.createdAt)}</p>
              </div>

              <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm md:grid-cols-2 md:text-right">
                <dt className="text-muted-foreground md:sr-only">Customer</dt>
                <dd className="text-foreground">{order.customerName ?? '-'}</dd>
                <dt className="text-muted-foreground md:sr-only">Total</dt>
                <dd className="font-medium text-foreground">{formatAmount(order)}</dd>
                <dt className="text-muted-foreground md:sr-only">Email</dt>
                <dd className="break-all">{order.customerEmail ? <a className="underline-offset-4 hover:underline" href={`mailto:${order.customerEmail}`}>{order.customerEmail}</a> : '-'}</dd>
                <dt className="text-muted-foreground md:sr-only">Phone</dt>
                <dd>{order.customerPhone ? <a className="underline-offset-4 hover:underline" href={`tel:${order.customerPhone}`}>{order.customerPhone}</a> : '-'}</dd>
                <dt className="text-muted-foreground md:sr-only">Address</dt>
                <dd className="text-muted-foreground md:col-span-2">{addressText(order)}</dd>
                <dt className="text-muted-foreground md:sr-only">Confirmation email</dt>
                <dd className="text-xs text-muted-foreground md:col-span-2">
                  Confirmation email: {order.confirmationEmailSentAt ? `sent ${formatDate(order.confirmationEmailSentAt)}` : 'not sent'}
                </dd>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
