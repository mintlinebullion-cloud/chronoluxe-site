import { z } from 'zod'
import {
  defaultSchema,
  defineCollection,
  defineConfig,
  fields,
} from 'v0-cms/config'

const pageType = z.enum(['home', 'category', 'editorial', 'policy', 'utility'])
const category = z.enum(['watches', 'handbags', 'accessories', 'auctions'])

// owner: our own photograph. supplier: supplied by a supplier/dealer with written permission.
// brand-press: brand media image whose terms (or a written agreement) allow our use.
// illustrative: not a photo of the piece and not a licensed product photo.
const photoSource = z.enum(['owner', 'supplier', 'brand-press', 'illustrative'])

const productPhoto = z
  .object({
    src: fields.image(),
    alt: z.string().min(1).meta({ description: 'Brand, model and reference, plus the view shown' }),
    source: photoSource,
    credit: z.string().min(1).meta({ description: 'Who took or supplied the photo' }),
    permission: fields.textarea().optional().meta({
      description: 'Written permission or licence: document, email, or terms reference and scope. Required unless illustrative.',
    }),
    permissionDate: fields.date().optional(),
    showsActualPiece: z.boolean().default(false).meta({ description: 'This photo shows the specific piece we are selling' }),
  })
  .superRefine((photo, ctx) => {
    if (photo.source !== 'illustrative' && !photo.permission?.trim()) {
      ctx.addIssue({ code: 'custom', path: ['permission'], message: 'Record the permission for this photo, or mark it illustrative.' })
    }
    if ((photo.source === 'illustrative' || photo.source === 'brand-press') && photo.showsActualPiece) {
      ctx.addIssue({ code: 'custom', path: ['showsActualPiece'], message: 'Illustrative and brand images never show the actual piece.' })
    }
  })

export default defineConfig({
  collections: {
    pages: defineCollection({
      label: 'Site pages and policies',
      schema: defaultSchema.extend({
        pageType: pageType.default('editorial'),
        category: category.optional(),
        eyebrow: z.string().optional(),
      }),
    }),
    products: defineCollection({
      label: 'Verified product listings',
      schema: defaultSchema.extend({
        brand: z.string().min(1),
        model: z.string().min(1),
        category,
        reference: z.string().optional(),
        condition: z.enum(['new', 'pre-owned', 'vintage']).optional(),
        priceAED: z.number().nonnegative().optional(),
        inventoryStatus: z.enum(['available', 'on-request', 'reserved', 'sold']),
        authenticityDetails: z.string().optional(),
        deliveryTerms: z.string().min(1),
        returnTerms: z.string().min(1),
        additionalFees: z.string().min(1),
        photos: z.array(productPhoto).default([]),
        // Legacy single-image fields; read as an illustrative photo when present. Use `photos` instead.
        image: fields.image().optional(),
        imageIsIllustrative: z.boolean().default(false),
      }),
    }),
  },
})
