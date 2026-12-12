import Link from 'next/link'
import { ChevronLeft, ChevronRight, MessageCircle, X } from 'lucide-react'
import { Content } from 'v0-cms/react'
import { ProductCard, formatAED } from '@/components/product-card'
import type { ProductEntry, SitePage } from '@/lib/cms'
import { SORTS, collectionHref, sortLabels, type CollectionQuery } from '@/lib/collection-query'
import { conditionLabels, type Condition } from '@/lib/listing-rules'
import type { PublicPhoto } from '@/lib/listings'
import type { Availability } from '@/lib/orders'

export type CollectionItem = {
  product: ProductEntry
  photo?: PublicPhoto
  status: Availability
  enquiryOnly: boolean
  visiblePrice: number | null
}
export type CollectionBrand = { name: string; count: number }

const availabilityLabels: Record<Availability, string> = { available: 'Available', reserved: 'Reserved', sold: 'Sold' }

const fieldClass =
  'h-11 w-full rounded-sm border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  )
}

export function CollectionPage({
  page,
  items,
  total,
  collectionTotal,
  start,
  totalPages,
  query,
  brands,
  conditions,
  pricesShown,
}: {
  page: SitePage
  items: CollectionItem[]
  total: number
  collectionTotal: number
  start: number
  totalPages: number
  query: CollectionQuery
  brands: CollectionBrand[]
  conditions: Condition[]
  pricesShown: boolean
}) {
  const basePath = `/${page.slug}`
  const href = (overrides: Partial<CollectionQuery>) => collectionHref(basePath, query, overrides)

  const activeFilters = [
    query.brand && { label: query.brand, href: href({ brand: undefined }) },
    query.availability && { label: availabilityLabels[query.availability], href: href({ availability: undefined }) },
    query.condition && { label: conditionLabels[query.condition], href: href({ condition: undefined }) },
    query.min !== undefined && { label: `From ${formatAED(query.min)}`, href: href({ min: undefined }) },
    query.max !== undefined && { label: `Up to ${formatAED(query.max)}`, href: href({ max: undefined }) },
  ].filter((filter): filter is { label: string; href: string } => Boolean(filter))

  const rangeText =
    total === 0 ? 'No pieces' : total <= items.length ? `${total} ${total === 1 ? 'piece' : 'pieces'}` : `${start + 1}–${start + items.length} of ${total} pieces`

  return (
    <main className="min-h-[70vh]">
      <section className="border-b border-border">
        <div className="site-container flex flex-col gap-6 py-12 sm:py-16 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-2xl flex-col gap-4">
            <p className="text-xs uppercase tracking-[0.22em] text-accent">Collection</p>
            <h1 className="text-balance font-serif text-5xl leading-none text-foreground sm:text-6xl">
              {query.brand ? `${query.brand} ${page.title.toLowerCase()}` : page.title}
            </h1>
            {page.description && <p className="text-pretty text-base leading-relaxed text-muted-foreground">{page.description}</p>}
          </div>
        </div>
      </section>

      <div className="site-container py-10 sm:py-14">
        {collectionTotal > 0 && (
          <form method="get" action={basePath} aria-label="Filter and sort" className="mb-6 flex flex-col gap-5 rounded-sm border border-border bg-card p-4 sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {brands.length > 1 && (
                <Field label="Brand" htmlFor="filter-brand">
                  <select id="filter-brand" name="brand" defaultValue={query.brand ?? ''} className={fieldClass}>
                    <option value="">All brands</option>
                    {brands.map((brand) => (
                      <option key={brand.name} value={brand.name}>
                        {brand.name} ({brand.count})
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              <Field label="Availability" htmlFor="filter-availability">
                <select id="filter-availability" name="availability" defaultValue={query.availability ?? ''} className={fieldClass}>
                  <option value="">Any</option>
                  {(Object.keys(availabilityLabels) as Availability[]).map((value) => (
                    <option key={value} value={value}>
                      {availabilityLabels[value]}
                    </option>
                  ))}
                </select>
              </Field>
              {conditions.length > 1 && (
                <Field label="Condition" htmlFor="filter-condition">
                  <select id="filter-condition" name="condition" defaultValue={query.condition ?? ''} className={fieldClass}>
                    <option value="">Any</option>
                    {conditions.map((value) => (
                      <option key={value} value={value}>
                        {conditionLabels[value]}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              {pricesShown && (
                <>
                  <Field label="Min price (AED)" htmlFor="filter-min">
                    <input id="filter-min" name="min" type="number" inputMode="numeric" min={0} step={1000} placeholder="Any" defaultValue={query.min} className={fieldClass} />
                  </Field>
                  <Field label="Max price (AED)" htmlFor="filter-max">
                    <input id="filter-max" name="max" type="number" inputMode="numeric" min={0} step={1000} placeholder="Any" defaultValue={query.max} className={fieldClass} />
                  </Field>
                </>
              )}
              <Field label="Sort by" htmlFor="filter-sort">
                <select id="filter-sort" name="sort" defaultValue={query.sort} className={fieldClass}>
                  {SORTS.filter((value) => pricesShown || !value.startsWith('price')).map((value) => (
                    <option key={value} value={value}>
                      {sortLabels[value]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center rounded-sm bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Show results
              </button>
              {(activeFilters.length > 0 || query.sort !== 'newest') && (
                <Link href={basePath} className="text-sm text-foreground underline underline-offset-4 hover:text-muted-foreground">
                  Clear all
                </Link>
              )}
              {pricesShown && <p className="text-xs leading-relaxed text-muted-foreground">Price filters include only pieces with a published price.</p>}
            </div>
          </form>
        )}

        {collectionTotal > 0 && (
          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {rangeText}
            </p>
            {activeFilters.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Active filters">
                {activeFilters.map((filter) => (
                  <li key={filter.label}>
                    <Link
                      href={filter.href}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-sm border border-border bg-card px-3 text-sm text-foreground transition-colors hover:border-foreground/40"
                    >
                      {filter.label}
                      <X aria-hidden="true" size={14} />
                      <span className="sr-only">Remove filter</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {items.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3">
            {items.map(({ product, photo, status, enquiryOnly }, index) => (
              <ProductCard key={product.slug} product={product} photo={photo} availability={status} enquiryOnly={enquiryOnly} priority={index < 3} />
            ))}
          </div>
        ) : collectionTotal > 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-sm bg-muted px-6 py-16 text-center">
            <h2 className="font-serif text-3xl text-foreground">No pieces match these filters</h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">Try removing a filter, or ask our team to source a specific piece.</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link href={basePath} className="inline-flex min-h-11 items-center rounded-sm border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/40">
                Clear all filters
              </Link>
              <Link href="/contact" className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
                <MessageCircle aria-hidden="true" size={16} /> Ask about a piece
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-sm bg-muted px-6 py-16 text-center">
            <h2 className="font-serif text-3xl text-foreground">This collection is being updated</h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              We only display verified pieces. Contact our team to ask about current availability.
            </p>
            <Link href="/contact" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-sm bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
              <MessageCircle aria-hidden="true" size={16} /> Ask about availability
            </Link>
          </div>
        )}

        {totalPages > 1 && (
          <nav aria-label="Pagination" className="mt-14 flex items-center justify-between gap-4 border-t border-border pt-8">
            {query.page > 1 ? (
              <Link href={href({ page: query.page - 1 })} rel="prev" className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-border px-4 text-sm text-foreground transition-colors hover:border-foreground/40">
                <ChevronLeft aria-hidden="true" size={16} /> Previous
              </Link>
            ) : (
              <span />
            )}
            <p className="text-sm text-muted-foreground">
              Page {query.page} of {totalPages}
            </p>
            {query.page < totalPages ? (
              <Link href={href({ page: query.page + 1 })} rel="next" className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-border px-4 text-sm text-foreground transition-colors hover:border-foreground/40">
                Next <ChevronRight aria-hidden="true" size={16} />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}

        {page.body && (
          <div className="cms-prose mt-16 max-w-3xl border-t border-border pt-10">
            <Content markdown={page.body} />
          </div>
        )}
      </div>
    </main>
  )
}
