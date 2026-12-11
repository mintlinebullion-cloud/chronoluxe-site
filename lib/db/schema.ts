import { boolean, integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  stripeSessionId: text('stripe_session_id').notNull().unique(),
  paymentIntentId: text('payment_intent_id'),
  productSlug: text('product_slug').notNull(),
  productTitle: text('product_title').notNull(),
  amountTotal: integer('amount_total').notNull(),
  currency: text('currency').notNull(),
  status: text('status').notNull().default('pending'),
  livemode: boolean('livemode').notNull(),
  customerEmail: text('customer_email'),
  customerName: text('customer_name'),
  customerPhone: text('customer_phone'),
  shippingAddress: jsonb('shipping_address'),
  confirmationEmailSentAt: timestamp('confirmation_email_sent_at', { withTimezone: true }),
  ownerNotifiedAt: timestamp('owner_notified_at', { withTimezone: true }),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export type Order = typeof orders.$inferSelect
