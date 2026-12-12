import { AuctionDatesPage } from '@/components/auction-dates-page'
import { AuthenticityAnswers } from '@/components/authenticity-answers'
import { CollectionPage, type CollectionItem } from '@/components/collection-page'
import { ContentPage } from '@/components/content-page'
import { getUpcomingAuctions } from '@/lib/auction-schedule'
import { cms, type ProductEntry, type SitePage } from '@/lib/cms'
import { PAGE_SIZE, parseCollectionQuery, type RawSearchParams } from '@/lib/collection-query'
import { CONDITIONS } from '@/lib/listing-rules'
import { getPublicListings } from '@/lib/listings'
import { getAvailability, type Availability } from '@/lib/orders'
import { isPriceApproved } from '@/lib/price-approvals'
import { getPublicImportedLots } from '@/lib/public-lots'
import { checkoutDisabledReason } from '@/lib/stripe'

const dateOf = (product: ProductEntry) => (product as ProductEntry & { date?: string }).date ?? ''

export async function PageRenderer({ page, searchParams = {} }: { page: SitePage; searchParams?: RawSearchParams }) {
  if (page.data.pageType !== 'category' || !page.data.category) {
    return <ContentPage page={page}>{page.slug === 'authenticity' ? <AuthenticityAnswers /> : null}</ContentPage>
  }

  if (page.data.category === 'auctions') {
    let hasLots = false
    try {
      hasLots = (await getPublicImportedLots()).length > 0
    } catch (error) {
      console.error('Auction lot lookup failed', error)
    }
    return <AuctionDatesPage page={page} dates={getUpcomingAuctions(6)} hasLots={hasLots} />
  }

  const entries = (await cms.getEntries('products')) as ProductEntry[]
  const published = entries.filter((product) => product.data.status === 'published' && product.data.category === page.data.category)
  const listings = await getPublicListings(published)

  let availability = new Map<string, Availability>()
  try {
    availability = await getAvailability(listings.map((listing) => listing.product.slug))
  } catch (error) {
    console.error('Availability lookup failed', error)
  }

  const allItems: CollectionItem[] = listings.map(({ product, photos, buyNow }) => {
    const enquiryOnly = !buyNow.ready || Boolean(checkoutDisabledReason)
    const status: Availability =
      product.data.inventoryStatus === 'available' ? availability.get(product.slug) ?? 'available' : product.data.inventoryStatus
    return { product, photo: photos[0], status, enquiryOnly, visiblePrice: isPriceApproved(product.slug) ? product.data.priceAED ?? null : null }
  })

  const query = parseCollectionQuery(searchParams)

  const brandCounts = new Map<string, number>()
  for (const { product } of allItems) brandCounts.set(product.data.brand, (brandCounts.get(product.data.brand) ?? 0) + 1)
  const brands = [...brandCounts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, count]) => ({ name, count }))
  const conditions = CONDITIONS.filter((condition) => allItems.some((item) => item.product.data.condition === condition))
  const pricesShown = allItems.some((item) => item.visiblePrice !== null)

  // Only honour values that exist in this collection; anything else is ignored.
  query.brand = brands.find((entry) => entry.name.toLowerCase() === query.brand?.toLowerCase())?.name
  if (!pricesShown) {
    query.min = query.max = undefined
    query.sort = 'newest'
  }

  const priceFilterActive = query.min !== undefined || query.max !== undefined
  const filtered = allItems.filter((item) => {
    if (query.brand && item.product.data.brand !== query.brand) return false
    if (query.availability && item.status !== query.availability) return false
    if (query.condition && item.product.data.condition !== query.condition) return false
    if (priceFilterActive) {
      if (item.visiblePrice === null) return false
      if (query.min !== undefined && item.visiblePrice < query.min) return false
      if (query.max !== undefined && item.visiblePrice > query.max) return false
    }
    return true
  })

  // Pieces without a published price go last in price sorts rather than being treated as zero.
  const priceKey = (item: CollectionItem, direction: 1 | -1) => (item.visiblePrice === null ? Number.POSITIVE_INFINITY : item.visiblePrice * direction)
  filtered.sort((a, b) => {
    if (query.sort === 'price-asc') return priceKey(a, 1) - priceKey(b, 1) || dateOf(b.product).localeCompare(dateOf(a.product))
    if (query.sort === 'price-desc') return priceKey(a, -1) - priceKey(b, -1) || dateOf(b.product).localeCompare(dateOf(a.product))
    return dateOf(b.product).localeCompare(dateOf(a.product)) || a.product.title.localeCompare(b.product.title)
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  query.page = Math.min(query.page, totalPages)
  const start = (query.page - 1) * PAGE_SIZE

  return (
    <CollectionPage
      page={page}
      items={filtered.slice(start, start + PAGE_SIZE)}
      total={filtered.length}
      collectionTotal={allItems.length}
      start={start}
      totalPages={totalPages}
      query={query}
      brands={brands}
      conditions={conditions}
      pricesShown={pricesShown}
    />
  )
}
