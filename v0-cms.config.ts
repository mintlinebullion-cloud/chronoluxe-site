import { z } from 'zod'
import {
  defaultSchema,
  defineCollection,
  defineConfig,
  fields,
} from 'v0-cms/config'

const pageType = z.enum(['home', 'category', 'editorial', 'policy', 'utility'])
const category = z.enum(['watches', 'handbags', 'accessories', 'auctions'])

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
        image: fields.image().optional(),
        imageIsIllustrative: z.boolean().default(false),
      }),
    }),
  },
})
