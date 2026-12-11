import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ArrowLeft, Mail, Phone } from 'lucide-react'
import { ProductVisual } from '@/components/product-visual'
import { BuyNow } from '@/components/buy-now'
import { cms, formatPrice, inventoryLabels, isPurchasable, type ProductEntry } from '@/lib/cms'

async function getPublishedProduct(slug: string) {
  const product = (await cms.getEntry('products', slug)) as ProductEntry | null
  return product?.data.status === 'published' ? product : null
}

export async function generateStaticParams() {
  const products = (await cms.getEntries('products')) as ProductEntry[]
  return products.filter((product) => product.data.status === 'published').map((product) => ({ slug: product.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const product = await getPublishedProduct(slug)
  if (!product) return {}
  return { title: product.title, description: product.description }
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const product = await getPublishedProduct(slug)
  if (!product) notFound()

  const purchasable = isPurchasable(product)
  const subject = encodeURIComponent(`Enquiry: ${product.title}`)
  return (
    <main className="site-container min-h-[70vh] py-10 sm:py-14">
      <Link href={`/${product.data.category}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft aria-hidden="true" size={15} /> Back to {product.data.category}</Link>
      <div className="mt-8 grid gap-9 lg:grid-cols-2 lg:gap-14">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          <ProductVisual product={product} priority sizes="(max-width: 1024px) 100vw, 50vw" />
        </div>
        <div className="flex flex-col justify-center">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">{[product.data.brand, product.data.condition].filter(Boolean).join(' · ')}</p>
          <h1 className="mt-3 text-balance text-4xl font-medium tracking-[-0.04em] text-foreground">{product.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Model: {product.data.model}{product.data.reference && ` · Ref. ${product.data.reference}`}</p>
          {product.description && <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{product.description}</p>}
          <p className="mt-6 border-y border-border py-4 text-2xl font-medium text-foreground">{formatPrice(product.data.priceAED)}</p>
          <dl className="grid gap-4 py-6 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Availability</dt><dd className="mt-1 font-medium text-foreground">{inventoryLabels[product.data.inventoryStatus]}</dd></div>
            <div><dt className="text-muted-foreground">Delivery terms</dt><dd className="mt-1 leading-relaxed text-foreground">{product.data.deliveryTerms}</dd></div>
            <div><dt className="text-muted-foreground">Returns</dt><dd className="mt-1 leading-relaxed text-foreground">{product.data.returnTerms}</dd></div>
            <div><dt className="text-muted-foreground">Additional fees</dt><dd className="mt-1 leading-relaxed text-foreground">{product.data.additionalFees}</dd></div>
          </dl>
          {product.data.authenticityDetails && <div className="border-t border-border py-5 text-sm leading-relaxed"><h2 className="font-medium text-foreground">Supporting documents</h2><p className="mt-2 text-muted-foreground">{product.data.authenticityDetails}</p></div>}
          {purchasable && (
            <div className="mb-5">
              <BuyNow slug={product.slug} priceLabel={formatPrice(product.data.priceAED)} onRequest={product.data.inventoryStatus === 'on-request'} />
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-3">
            <a href={`mailto:chrono.luxedxb@gmail.com?subject=${subject}`} className={purchasable ? 'inline-flex min-h-12 items-center justify-center gap-2 border border-border px-5 text-sm text-foreground hover:border-primary' : 'inline-flex min-h-12 items-center justify-center gap-2 bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90'}><Mail aria-hidden="true" size={16} /> Enquire about this item</a>
            <a href="tel:+971559688837" className="inline-flex min-h-12 items-center justify-center gap-2 border border-border px-5 text-sm text-foreground hover:border-primary"><Phone aria-hidden="true" size={16} /> Call</a>
          </div>
          {!purchasable && <p className="mt-4 text-xs leading-relaxed text-muted-foreground">This piece is priced on request. Contact us and we will confirm the price and terms in writing.</p>}
        </div>
      </div>
    </main>
  )
}
