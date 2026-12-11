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
    category: 'watches' | 'handbags' | 'accessories' | 'auctions'
    reference?: string
    condition?: 'new' | 'pre-owned' | 'vintage'
    priceAED?: number
    inventoryStatus: 'available' | 'on-request' | 'reserved' | 'sold'
    authenticityDetails?: string
    deliveryTerms: string
    returnTerms: string
    additionalFees: string
    image?: string
    imageIsIllustrative?: boolean
  }
}

export const inventoryLabels: Record<ProductEntry['data']['inventoryStatus'], string> = {
  available: 'Available',
  'on-request': 'Sourced on request',
  reserved: 'Reserved',
  sold: 'Sold',
}

export type PurchasableProduct = ProductEntry & { data: ProductEntry['data'] & { priceAED: number } }

export function isPurchasable(product: ProductEntry): product is PurchasableProduct {
  const price = product.data.priceAED
  return (
    product.data.status === 'published' &&
    product.data.category !== 'auctions' &&
    (product.data.inventoryStatus === 'available' || product.data.inventoryStatus === 'on-request') &&
    typeof price === 'number' &&
    Number.isFinite(price) &&
    price > 0
  )
}

export async function getPurchasableProduct(slug: string) {
  const product = (await cms.getEntry('products', slug)) as ProductEntry | null
  return product && isPurchasable(product) ? product : null
}

export function formatPrice(value?: number) {
  if (value === undefined) return 'Price on request'
  return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(value)
}
