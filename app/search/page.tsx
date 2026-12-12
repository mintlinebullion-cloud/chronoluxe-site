import type { Metadata } from 'next'
import Link from 'next/link'
import { ProductCard } from '@/components/product-card'
import { cms, type ProductEntry } from '@/lib/cms'
import { getPublicListings } from '@/lib/listings'
import { getAvailability, type Availability } from '@/lib/orders'
import { checkoutDisabledReason } from '@/lib/stripe'

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search Chrono Luxe watches, handbags and accessories by brand, model or reference.',
  robots: { index: false, follow: true },
}

export const dynamic = 'force-dynamic'

const MAX_RESULTS = 48

function normalise(text: string) {
  return text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ')
}

function matches(product: ProductEntry, terms: string[]) {
  const haystack = normalise([product.data.brand, product.data.model, product.data.reference ?? '', product.title].join(' '))
  const compact = haystack.replace(/\s+/g, '')
  return terms.every((term) => haystack.includes(term) || compact.includes(term))
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = (await searchParams).q
  const q = typeof raw === 'string' ? raw.trim().slice(0, 80) : ''
  const terms = normalise(q).split(/\s+/).filter(Boolean).slice(0, 6)

  let results: { product: ProductEntry; photo?: (Awaited<ReturnType<typeof getPublicListings>>)[number]['photos'][number]; status: Availability; enquiryOnly: boolean }[] = []
  let total = 0

  if (terms.length > 0) {
    const entries = (await cms.getEntries('products')) as ProductEntry[]
    const published = entries.filter((product) => product.data.status === 'published' && product.data.category !== 'auctions')
    const listings = (await getPublicListings(published)).filter((listing) => matches(listing.product, terms))
    total = listings.length
    const shown = listings.slice(0, MAX_RESULTS)

    let availability = new Map<string, Availability>()
    try {
      availability = await getAvailability(shown.map((listing) => listing.product.slug))
    } catch (error) {
      console.error('Availability lookup failed', error)
    }

    results = shown.map(({ product, photos, buyNow }) => ({
      product,
      photo: photos[0],
      status: product.data.inventoryStatus === 'available' ? availability.get(product.slug) ?? 'available' : product.data.inventoryStatus,
      enquiryOnly: !buyNow.ready || Boolean(checkoutDisabledReason),
    }))
  }

  return (
    <main className="site-container py-12 sm:py-16">
      <p className="text-xs uppercase tracking-[0.2em] text-accent-ink">Search</p>
      <h1 className="mt-3 font-serif text-4xl text-foreground sm:text-5xl">{q ? `Results for "${q}"` : 'Search the collection'}</h1>

      <form action="/search" method="get" role="search" className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
        <label htmlFor="search-page-input" className="sr-only">
          Search by brand, model or reference
        </label>
        <input
          id="search-page-input"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={80}
          placeholder="For example: Cartier Santos or 15202ST"
          className="min-h-12 flex-1 rounded-sm border border-border bg-card px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-primary"
        />
        <button type="submit" className="min-h-12 rounded-sm bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Search
        </button>
      </form>

      {terms.length > 0 && (
        <p role="status" className="mt-8 text-sm text-muted-foreground">
          {total === 0 ? 'No pieces match your search.' : total === 1 ? '1 piece' : `${total} pieces`}
          {total > MAX_RESULTS && ` · showing the first ${MAX_RESULTS}. Add a model or reference to narrow it down.`}
        </p>
      )}

      {total === 0 && terms.length > 0 && (
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Looking for something specific? <Link href={`/contact?message=${encodeURIComponent(`I am looking for: ${q}`)}`} className="text-foreground underline underline-offset-4">Ask us to source it</Link>.
        </p>
      )}

      {results.length > 0 && (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {results.map(({ product, photo, status, enquiryOnly }, index) => (
            <li key={product.slug}>
              <ProductCard product={product} photo={photo} availability={status} enquiryOnly={enquiryOnly} priority={index < 4} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
