import { createCms } from 'v0-cms'
import config from '@/v0-cms.config'

export const cms = createCms({ config })

export type SitePage = {
  slug: string
  title: string
  description?: string
  body: string
  data: {
    status: 'draft' | 'published'
    pageType: 'home' | 'category' | 'editorial' | 'policy' | 'utility'
    category?: 'watches' | 'handbags' | 'accessories' | 'auctions'
    eyebrow?: string
  }
}

export type ProductEntry = {
  slug: string
  title: string
  description?: string
  data: {
    status: 'draft' | 'published'
    brand: string
    model: string
    reference?: string
    category: 'watches' | 'handbags' | 'accessories' | 'auctions'
    condition: 'new' | 'pre-owned' | 'vintage'
    priceAED: number
    inventoryStatus: 'available' | 'reserved' | 'sold'
    authenticityDetails?: string
    deliveryTerms: string
    returnTerms: string
    additionalFees: string
    image: string
  }
}

export const inventoryLabels: Record<ProductEntry['data']['inventoryStatus'], string> = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
}
