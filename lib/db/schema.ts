import { sql } from 'drizzle-orm'
import { boolean, index, integer, jsonb, numeric, pgTable, pgView, serial, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core'

export type OrderStatus = 'pending' | 'paid' | 'expired' | 'failed'

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  stripeSessionId: text('stripe_session_id').notNull().unique(),
  paymentIntentId: text('payment_intent_id'),
  productSlug: text('product_slug').notNull(),
  productTitle: text('product_title').notNull(),
  amountTotal: integer('amount_total').notNull(),
  currency: text('currency').notNull(),
  status: text('status').$type<OrderStatus>().notNull().default('pending'),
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
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  attemptToken: text('attempt_token'),
  clientKey: text('client_key'),
}, (table) => [
  uniqueIndex('orders_one_active_per_product')
    .on(table.productSlug)
    .where(sql`status in ('pending', 'paid')`),
  index('orders_client_key_created_at').on(table.clientKey, table.createdAt),
])

export type Order = typeof orders.$inferSelect

export const listingOverrides = pgTable('listing_overrides', {
  slug: text('slug').primaryKey(),
  priceAED: numeric('price_aed', { precision: 12, scale: 2 }),
  inventoryStatus: text('inventory_status'),
  condition: text('condition'),
  authenticityDetails: text('authenticity_details'),
  reference: text('reference'),
  ownerPublish: boolean('owner_publish').notNull().default(false),
  version: integer('version').notNull().default(1),
  updatedBy: text('updated_by'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const listingPhotos = pgTable('listing_photos', {
  id: serial('id').primaryKey(),
  listingSlug: text('listing_slug').notNull(),
  blobPathname: text('blob_pathname').notNull().unique(),
  source: text('source').notNull(),
  permissionBy: text('permission_by'),
  evidence: text('evidence'),
  altText: text('alt_text').notNull(),
  position: integer('position').notNull(),
  isMain: boolean('is_main').notNull().default(false),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
  bytes: integer('bytes').notNull(),
  createdBy: text('created_by'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const listingAudit = pgTable('listing_audit', {
  id: serial('id').primaryKey(),
  listingSlug: text('listing_slug').notNull(),
  actor: text('actor').notNull(),
  field: text('field').notNull(),
  oldValue: text('old_value'),
  newValue: text('new_value'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export type AuctionStatus = 'open' | 'awaiting_payment' | 'paid' | 'no_sale' | 'defaulted' | 'cancelled'
export type RegistrationStatus = 'pending' | 'held' | 'captured' | 'released' | 'failed'

export const auctions = pgTable('auctions', {
  id: serial('id').primaryKey(),
  listingSlug: text('listing_slug').notNull(),
  title: text('title').notNull(),
  openingAED: integer('opening_aed').notNull(),
  reserveAED: integer('reserve_aed'),
  depositFils: integer('deposit_fils').notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  hardEndAt: timestamp('hard_end_at', { withTimezone: true }).notNull(),
  status: text('status').$type<AuctionStatus>().notNull().default('open'),
  currentBidAED: integer('current_bid_aed'),
  highBidderId: text('high_bidder_id'),
  bidCount: integer('bid_count').notNull().default(0),
  winnerId: text('winner_id'),
  winningBidAED: integer('winning_bid_aed'),
  depositCapturedFils: integer('deposit_captured_fils').notNull().default(0),
  paymentDueAt: timestamp('payment_due_at', { withTimezone: true }),
  balanceSessionId: text('balance_session_id'),
  balanceAttempt: integer('balance_attempt').notNull().default(0),
  winnerNotifiedAt: timestamp('winner_notified_at', { withTimezone: true }),
  closedAt: timestamp('closed_at', { withTimezone: true }),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  livemode: boolean('livemode').notNull(),
  createdBy: text('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const auctionRegistrations = pgTable('auction_registrations', {
  id: serial('id').primaryKey(),
  auctionId: integer('auction_id').notNull(),
  userId: text('user_id').notNull(),
  status: text('status').$type<RegistrationStatus>().notNull().default('pending'),
  depositFils: integer('deposit_fils').notNull(),
  paymentIntentId: text('payment_intent_id').unique(),
  termsAcceptedAt: timestamp('terms_accepted_at', { withTimezone: true }).notNull(),
  heldAt: timestamp('held_at', { withTimezone: true }),
  settledAt: timestamp('settled_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const auctionBids = pgTable('auction_bids', {
  id: serial('id').primaryKey(),
  auctionId: integer('auction_id').notNull(),
  userId: text('user_id').notNull(),
  registrationId: integer('registration_id').notNull(),
  amountAED: integer('amount_aed').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const authUser = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
})

export type EnquiryKind = 'contact' | 'consign'

export const enquiries = pgTable('enquiries', {
  id: serial('id').primaryKey(),
  kind: text('kind').$type<EnquiryKind>().notNull(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  message: text('message').notNull(),
  listingSlug: text('listing_slug'),
  auctionDate: text('auction_date'),
  details: jsonb('details').$type<Record<string, string | number | null>>(),
  photoPathnames: jsonb('photo_pathnames').$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  clientKey: text('client_key').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('enquiries_client_key_created_at').on(table.clientKey, table.createdAt),
])

export type Enquiry = typeof enquiries.$inferSelect

/** null = not set by the owner, so nothing is shown publicly for that item. */
export const listingInclusions = pgTable('listing_inclusions', {
  slug: text('slug').primaryKey(),
  box: boolean('box'),
  papers: boolean('papers'),
  conditionReport: boolean('condition_report'),
  invoice: boolean('invoice'),
  updatedBy: text('updated_by').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const auctionLots = pgTable('auction_lots', {
  id: serial('id').primaryKey(),
  auctionDate: text('auction_date').notNull(),
  listingSlug: text('listing_slug').notNull(),
  lotNumber: integer('lot_number').notNull(),
  estimateLowAED: integer('estimate_low_aed').notNull(),
  estimateHighAED: integer('estimate_high_aed').notNull(),
  conditionReport: text('condition_report').notNull(),
  documents: text('documents'),
  createdBy: text('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('auction_lots_date_listing').on(table.auctionDate, table.listingSlug),
  uniqueIndex('auction_lots_date_number').on(table.auctionDate, table.lotNumber),
])

export type AuctionLot = typeof auctionLots.$inferSelect

export const lotImportAudit = pgTable('lot_import_audit', {
  id: serial('id').primaryKey(),
  actor: text('actor').notNull(),
  action: text('action').notNull(),
  fileName: text('file_name'),
  fileSha256: text('file_sha256').notNull(),
  rowCount: integer('row_count').notNull(),
  inserted: integer('inserted').notNull().default(0),
  updated: integer('updated').notNull().default(0),
  lotNumbers: jsonb('lot_numbers').$type<number[]>().notNull().default([]),
  errors: jsonb('errors').$type<{ row: number; field?: string; message: string }[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

/** Admin only. Holds private columns (serial, reserve, deposit, year, notes). Public code must use importedLotsPublic. */
export const importedLotsAdmin = pgTable('imported_lots', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  lotNo: integer('lot_no').notNull().unique(),
  category: text('category').notNull(),
  brand: text('brand').notNull(),
  model: text('model').notNull(),
  reference: text('reference'),
  condition: text('condition').notNull(),
  boxAndPapers: boolean('box_and_papers').notNull(),
  startingBidAED: integer('starting_bid_aed'),
  papersDetails: text('papers_details'),
  year: integer('year'),
  serialPrivate: text('serial_private'),
  reserveAED: integer('reserve_aed'),
  depositAED: integer('deposit_aed'),
  photoFiles: jsonb('photo_files').$type<string[]>().notNull().default([]),
  notes: text('notes'),
  publicNotes: text('public_notes'),
  importId: integer('import_id').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/** The public view: it has no private columns, so public queries cannot reach them. */
export const importedLotsPublic = pgView('imported_lots_public', {
  id: integer('id').notNull(),
  slug: text('slug').notNull(),
  lotNo: integer('lot_no').notNull(),
  category: text('category').notNull(),
  brand: text('brand').notNull(),
  model: text('model').notNull(),
  reference: text('reference'),
  condition: text('condition').notNull(),
  boxAndPapers: boolean('box_and_papers').notNull(),
  startingBidAED: integer('starting_bid_aed'),
  publicNotes: text('public_notes'),
}).existing()

export type Auction = typeof auctions.$inferSelect
export type AuctionRegistration = typeof auctionRegistrations.$inferSelect

export type ListingOverride = typeof listingOverrides.$inferSelect
export type ListingPhoto = typeof listingPhotos.$inferSelect
export type ListingAuditEntry = typeof listingAudit.$inferSelect
