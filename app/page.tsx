import { notFound } from 'next/navigation'
import { HomePage, type HomeArrival, type HomeBrand, type HomeCategory } from '@/components/home-page'
import { getUpcomingAuctions } from '@/lib/auction-schedule'
import { cms, type ProductEntry, type SitePage } from '@/lib/cms'
import { getPublicListings } from '@/lib/listings'
import { getPublicImportedLots, type PublicImportedLot } from '@/lib/public-lots'
import { checkoutDisabledReason } from '@/lib/stripe'

export const revalidate = 60

/** Counts come only from lots in the public view, never from hidden listings. */
function brandRow(lots: PublicImportedLot[]): HomeBrand[] {
  const byBrand = new Map<string, Map<string, number>>()
  for (const lot of lots) {
    const categories = byBrand.get(lot.brand) ?? new Map<string, number>()
    categories.set(lot.category, (categories.get(lot.category) ?? 0) + 1)
    byBrand.set(lot.brand, categories)
  }
  return [...byBrand.entries()]
    .map(([name, categories]) => {
      const count = [...categories.values()].reduce((sum, value) => sum + value, 0)
      const [topCategory] = [...categories.entries()].sort((a, b) => b[1] - a[1])[0]
      return { name, count, href: `/${topCategory}?brand=${encodeURIComponent(name)}` }
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 12)
}

export default async function Page() {
  const pages = (await cms.getEntries('pages')) as SitePage[]
  const published = pages.filter((page) => page.data.status === 'published')
  const home = published.find((page) => page.slug === 'home')
  if (!home) notFound()

  let lots: PublicImportedLot[] = []
  try {
    lots = await getPublicImportedLots()
  } catch (error) {
    console.error('Home lot lookup failed', error)
  }

  const categories: HomeCategory[] = published
    .filter((page) => page.data.pageType === 'category' && page.slug !== 'auctions')
    .map((page) => ({ page, count: lots.filter((lot) => lot.category === page.slug).length }))
    .filter((category) => category.count > 0)

  const products = ((await cms.getEntries('products')) as ProductEntry[]).filter(
    (product) => product.data.status === 'published' && product.data.inventoryStatus !== 'sold',
  )
  const dateOf = (product: ProductEntry) => (product as ProductEntry & { date?: string }).date ?? ''
  let arrivals: HomeArrival[] = []
  try {
    arrivals = (await getPublicListings(products))
      .filter((listing) => listing.photos.length > 0)
      .sort((a, b) => dateOf(b.product).localeCompare(dateOf(a.product)))
      .slice(0, 6)
      .map((listing) => ({
        product: listing.product,
        photo: listing.photos[0],
        enquiryOnly: !listing.buyNow.ready || Boolean(checkoutDisabledReason),
      }))
  } catch (error) {
    console.error('Home arrivals lookup failed', error)
  }

  return (
    <HomePage
      page={home}
      categories={categories}
      brands={brandRow(lots)}
      arrivals={arrivals}
      auctions={getUpcomingAuctions(2)}
      hasLots={lots.length > 0}
    />
  )
}
