import 'server-only'

import { Resend } from 'resend'
import type { Order } from '@/lib/db/schema'

export const OWNER_EMAIL = 'chrono.luxedxb@gmail.com'

let resendClient: Resend | undefined

function getResend() {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) throw new Error('RESEND_API_KEY is not configured')
  resendClient ??= new Resend(apiKey)
  return resendClient
}

function fromAddress() {
  const domain = process.env.RESEND_EMAIL_DOMAIN
  if (!domain) throw new Error('RESEND_EMAIL_DOMAIN is not configured')
  return `Chrono Luxe <orders@${domain}>`
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)
}

export function formatAmount(order: Pick<Order, 'amountTotal' | 'currency'>) {
  return new Intl.NumberFormat('en-AE', { style: 'currency', currency: order.currency.toUpperCase() }).format(order.amountTotal / 100)
}

function orderNumber(order: Order) {
  return `CL-${String(order.id).padStart(5, '0')}`
}

type ShippingAddress = { line1?: string | null; line2?: string | null; city?: string | null; state?: string | null; postal_code?: string | null; country?: string | null }

function addressLines(order: Order) {
  const a = (order.shippingAddress ?? {}) as ShippingAddress
  return [a.line1, a.line2, [a.city, a.state].filter(Boolean).join(', '), a.country].filter((l): l is string => Boolean(l))
}

async function send(params: { to: string; subject: string; html: string; text: string; replyTo?: string }, idempotencyKey: string) {
  const { error } = await getResend().emails.send({ from: fromAddress(), ...params }, { idempotencyKey })
  if (error) throw new Error(`Resend error: ${error.message}`)
}

export async function sendCustomerConfirmation(order: Order) {
  if (!order.customerEmail) return
  const number = orderNumber(order)
  const name = order.customerName ? escapeHtml(order.customerName) : 'there'
  const title = escapeHtml(order.productTitle)
  const address = addressLines(order).map(escapeHtml).join('<br>')
  const amount = formatAmount(order)

  await send(
    {
      to: order.customerEmail,
      replyTo: OWNER_EMAIL,
      subject: `Order confirmed: ${number}`,
      text: `Hello ${order.customerName ?? ''},\n\nThank you for your order with Chrono Luxe.\n\nOrder: ${number}\nItem: ${order.productTitle}\nTotal paid: ${amount}\n\nOur team will contact you to confirm insured delivery within the UAE. If we cannot deliver the item as described, you receive a full refund.\n\nQuestions? Reply to this email or call +971 55 968 8837.\n\nChrono Luxe, Dubai`,
      html: `<div style="font-family:Arial,sans-serif;color:#1c2321;max-width:560px;line-height:1.6">
<p style="letter-spacing:3px;font-size:13px;margin:0 0 24px">CHRONO LUXE</p>
<p>Hello ${name},</p>
<p>Thank you for your order. Your payment was received.</p>
<table style="border-collapse:collapse;width:100%;margin:16px 0;font-size:14px">
<tr><td style="padding:8px 0;border-top:1px solid #dcdfdc;color:#5c6660">Order</td><td style="padding:8px 0;border-top:1px solid #dcdfdc;text-align:right">${number}</td></tr>
<tr><td style="padding:8px 0;border-top:1px solid #dcdfdc;color:#5c6660">Item</td><td style="padding:8px 0;border-top:1px solid #dcdfdc;text-align:right">${title}</td></tr>
<tr><td style="padding:8px 0;border-top:1px solid #dcdfdc;border-bottom:1px solid #dcdfdc;color:#5c6660">Total paid</td><td style="padding:8px 0;border-top:1px solid #dcdfdc;border-bottom:1px solid #dcdfdc;text-align:right">${amount}</td></tr>
</table>
${address ? `<p style="font-size:14px"><span style="color:#5c6660">Delivery address</span><br>${address}</p>` : ''}
<p>Our team will contact you to confirm insured delivery within the UAE. If we cannot deliver the item as described, you receive a full refund.</p>
<p style="font-size:14px;color:#5c6660">Questions? Reply to this email or call +971 55 968 8837.</p>
</div>`,
    },
    `order-confirmation/${order.stripeSessionId}`,
  )
}

export async function sendOwnerNotification(order: Order) {
  const number = orderNumber(order)
  const lines = [
    `Order: ${number}`,
    `Item: ${order.productTitle} (${order.productSlug})`,
    `Total: ${formatAmount(order)}`,
    `Customer: ${order.customerName ?? '-'}`,
    `Email: ${order.customerEmail ?? '-'}`,
    `Phone: ${order.customerPhone ?? '-'}`,
    `Address: ${addressLines(order).join(', ') || '-'}`,
    `Stripe payment: ${order.paymentIntentId ?? order.stripeSessionId}`,
    order.livemode ? '' : 'TEST MODE: no real money was collected.',
  ].filter(Boolean)

  await send(
    {
      to: OWNER_EMAIL,
      subject: `${order.livemode ? '' : '[TEST] '}New paid order ${number}: ${order.productTitle}`,
      text: lines.join('\n'),
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6">${lines.map(escapeHtml).join('<br>')}</div>`,
    },
    `order-owner/${order.stripeSessionId}`,
  )
}
