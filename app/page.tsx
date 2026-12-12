import { notFound } from 'next/navigation'
import { HomePage, type HomeArrival, type HomeBrand, type HomeCategory } from '@/components/home-page'
import { getUpcomingAuctions } from '@/lib/auction-schedule'
import { cms, type ProductEntry, type SitePage } from '@/lib/cms'
import { getPublicListings } from '@/lib/listings'
import { checkoutDisabledReason } from '@/lib/stripe'

export const revalidate = 60

function brandRow(products: ProductEntry[]): HomeBrand[] {
  const byBrand = new Map<string, Map<string, number>>()
  for (const product of products) {
    const categories = byBrand.get(product.data.brand) ?? new Map<string, number>()
    const category = (product.data as { category?: string }).category ?? 'watches'
    categories.set(category, (categories.get(category) ?? 0) + 1)
    byBrand.set(product.data.brand, categories)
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

  const products = ((await cms.getEntries('products')) as ProductEntry[]).filter(
    (product) => product.data.status === 'published' && product.data.inventoryStatus !== 'sold',
  )

  const categories: HomeCategory[] = published
    .filter((page) => page.data.pageType === 'category')
    .map((page) => ({
      page,
      count: products.filter((product) => ((product.data as { category?: string }).category ?? 'watches') === page.slug).length,
    }))
    .filter((category) => category.page.slug !== 'auctions' && category.count > 0)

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
      brands={brandRow(products)}
      arrivals={arrivals}
      auctions={getUpcomingAuctions(2)}
    />
  )
}
