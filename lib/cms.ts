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
    photos?: ProductPhoto[]
    image?: string
    imageIsIllustrative?: boolean
  }
}

export type PhotoSource = 'owner' | 'supplier' | 'brand-press' | 'illustrative'

export type ProductPhoto = {
  src: string
  alt: string
  source: PhotoSource
  credit: string
  permission?: string
  permissionDate?: string
  showsActualPiece?: boolean
}

export const photoSourceLabels: Record<PhotoSource, string> = {
  owner: 'ChronoLuxe photograph',
  supplier: 'Supplier photograph, used with written permission',
  'brand-press': 'Brand image, used under licence',
  illustrative: 'Illustrative image',
}

export function productAltText(product: ProductEntry) {
  const { brand, model, reference } = product.data
  return reference ? `${brand} ${model}, reference ${reference}` : `${brand} ${model}`
}

export function getProductPhotos(product: ProductEntry): ProductPhoto[] {
  const photos = product.data.photos ?? []
  if (photos.length > 0 || !product.data.image) return photos
  return [
    {
      src: product.data.image,
      alt: `Illustrative image in the style of the ${productAltText(product)}; not a photograph of the actual piece`,
      source: 'illustrative',
      credit: 'Illustrative image, no product licence',
    },
  ]
}

export function isPermittedPhoto(photo: ProductPhoto) {
  return photo.source !== 'illustrative' && Boolean(photo.permission?.trim())
}

/** Photos ordered for display: actual-piece photos, then other permitted photos, then illustrative. */
export function getDisplayPhotos(product: ProductEntry) {
  const rank = (photo: ProductPhoto) => (isPermittedPhoto(photo) ? (photo.showsActualPiece ? 0 : 1) : 2)
  return [...getProductPhotos(product)].sort((a, b) => rank(a) - rank(b))
}

/** True when the listing has at least one photo of the actual piece or a licensed photo, with recorded permission. */
export function hasPermittedPhoto(product: ProductEntry) {
  return getProductPhotos(product).some(isPermittedPhoto)
}

export type PhotoStatus = 'actual-piece' | 'licensed' | 'illustrative-only' | 'none'

export function getPhotoStatus(product: ProductEntry): PhotoStatus {
  const photos = getProductPhotos(product)
  if (photos.some((photo) => isPermittedPhoto(photo) && photo.showsActualPiece)) return 'actual-piece'
  if (photos.some(isPermittedPhoto)) return 'licensed'
  return photos.length > 0 ? 'illustrative-only' : 'none'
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
