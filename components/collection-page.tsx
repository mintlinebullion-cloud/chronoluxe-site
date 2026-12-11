import Link from 'next/link'
import { ArrowRight, MessageCircle } from 'lucide-react'
import { Content } from 'v0-cms/react'
import { ProductVisual } from '@/components/product-visual'
import { formatPrice, inventoryLabels, type ProductEntry, type SitePage } from '@/lib/cms'

export function CollectionPage({ page, products }: { page: SitePage; products: ProductEntry[] }) {
  return (
    <main className="site-container min-h-[70vh] py-12 sm:py-16">
      <div className="max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.17em] text-muted-foreground">Collection · Dubai</p>
        <h1 className="mt-4 text-balance text-4xl font-medium tracking-[-0.04em] text-foreground sm:text-5xl">{page.title}</h1>
        <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">{page.description}</p>
      </div>
      <div className="mt-9 border-y border-border py-4 text-sm leading-relaxed text-muted-foreground">
        Models marked “Sourced on request” are not held in stock. We locate the piece for you, share photographs and documents, and confirm the final AED price in writing before you commit. Delivery is within the UAE only.
      </div>
      {products.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <Link key={product.slug} href={`/product/${product.slug}`} className="group border border-border bg-card">
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                <ProductVisual product={product} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{product.data.brand}</p>
                    <h2 className="mt-2 text-lg font-medium text-foreground">{product.title}</h2>
                    {product.data.reference && <p className="mt-1 font-mono text-xs text-muted-foreground">Ref. {product.data.reference}</p>}
                  </div>
                  <span className="shrink-0 text-right text-sm font-medium text-foreground">{formatPrice(product.data.priceAED)}</span>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                  <span>{inventoryLabels[product.data.inventoryStatus]}</span>
                  <span className="inline-flex items-center gap-1 text-foreground">View details <ArrowRight aria-hidden="true" size={14} /></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-8 border border-border bg-card px-6 py-12 text-center sm:px-12">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">No published listings</p>
          <h2 className="mt-4 text-2xl font-medium tracking-tight text-foreground">This collection is being updated.</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">We do not display sample or unverified products. Contact our team to ask about current availability.</p>
          <Link href="/contact" className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
            <MessageCircle aria-hidden="true" size={16} /> Ask about availability
          </Link>
        </div>
      )}
      {page.body && <div className="cms-prose mt-12 max-w-3xl"><Content markdown={page.body} /></div>}
    </main>
  )
}
