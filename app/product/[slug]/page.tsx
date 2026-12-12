import Link from 'next/link'
import { ProductGallery } from '@/components/product-gallery'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ArrowLeft, Mail, MessageCircle, Phone } from 'lucide-react'
import { BuyNow } from '@/components/buy-now'
import { WhatYouReceive } from '@/components/what-you-receive'
import { ProductShareSave } from '@/components/product-share-save'
import { company, whatsappHref } from '@/lib/company'
import { siteUrl } from '@/lib/site-url'
import { getInclusions } from '@/lib/inclusions'
import { type ProductEntry } from '@/lib/cms'
import { getPublicListing } from '@/lib/listings'
import { cookies } from 'next/headers'
import { checkoutDisabledReason } from '@/lib/stripe'
import { isPriceApproved } from '@/lib/price-approvals'
import { checkoutCookieName, getAvailability, hasOwnActiveHold, releaseExpiredHolds, type Availability } from '@/lib/orders'

function formatAED(value: number) {
  return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(value)
}

async function getPublishedProduct(slug: string) {
  const listing = await getPublicListing(slug)
  return listing ? Object.assign(listing.product, { ownerPhotos: listing.photos }) : null
}

export const dynamic = 'force-dynamic'

async function getLiveAvailability(product: ProductEntry): Promise<Availability> {
  if (product.data.inventoryStatus !== 'available') return product.data.inventoryStatus
  try {
    await releaseExpiredHolds(product.slug)
    const availability = (await getAvailability([product.slug])).get(product.slug) ?? 'available'
    if (availability === 'reserved') {
      const token = (await cookies()).get(checkoutCookieName(product.slug))?.value
      if (await hasOwnActiveHold(product.slug, token)) return 'available'
    }
    return availability
  } catch (error) {
    console.error('Availability lookup failed', error)
    return 'reserved'
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const product = await getPublishedProduct(slug)
  if (!product) return {}
  const image = product.ownerPhotos[0]
  return {
    title: product.title,
    description: product.description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: product.title,
      description: product.description,
      url: `/product/${product.slug}`,
      ...(image ? { images: [{ url: image.src, width: image.width, height: image.height, alt: image.alt }] } : {}),
    },
  }
}

type PublishedProduct = NonNullable<Awaited<ReturnType<typeof getPublishedProduct>>>

function productJsonLd(product: PublishedProduct, availability: Availability) {
  const url = `${siteUrl}/product/${product.slug}`
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description,
    brand: { '@type': 'Brand', name: product.data.brand },
    url,
    image: product.ownerPhotos.map((photo) => new URL(photo.src, siteUrl).toString()),
    itemCondition: product.data.condition === 'new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
    offers: isPriceApproved(product.slug)
      ? {
          '@type': 'Offer',
          url,
          priceCurrency: 'AED',
          price: product.data.priceAED,
          availability: availability === 'available' ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          seller: { '@type': 'Organization', name: company.legalName },
        }
      : undefined,
  }
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const product = await getPublishedProduct(slug)
  if (!product) notFound()

  const [availability, inclusions] = await Promise.all([getLiveAvailability(product), getInclusions(product.slug)])
  const priceLabel = isPriceApproved(product.slug) ? formatAED(product.data.priceAED) : null
  return (
    <main className="site-container min-h-[70vh] py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productJsonLd(product, availability) }} />
      <Link href={`/${product.data.category}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft aria-hidden="true" size={15} /> Back to {product.data.category}</Link>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ProductGallery photos={product.ownerPhotos} brand={product.data.brand} />
        </div>
        <div className="flex flex-col">
          <p className="text-xs uppercase tracking-[0.2em] text-accent">{product.data.brand} · <span className="capitalize">{product.data.condition}</span></p>
          <h1 className="mt-3 text-balance font-serif text-4xl leading-tight text-foreground sm:text-5xl">{product.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Model: {product.data.model}</p>
          {product.description && <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{product.description}</p>}
          {priceLabel ? (
            <p className="mt-6 border-y border-border py-4 text-2xl font-medium text-foreground">{priceLabel}</p>
          ) : (
            <p className="mt-6 border-y border-border py-4 text-sm text-muted-foreground">Price on enquiry</p>
          )}
          <section aria-labelledby="spec-heading" className="py-6">
            <h2 id="spec-heading" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Specification</h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Brand</dt><dd className="text-foreground">{product.data.brand}</dd>
              <dt className="text-muted-foreground">Model</dt><dd className="text-foreground">{product.data.model}</dd>
              {product.data.reference && (<><dt className="text-muted-foreground">Reference</dt><dd className="text-foreground">{product.data.reference}</dd></>)}
              <dt className="text-muted-foreground">Condition</dt><dd className="capitalize text-foreground">{product.data.condition}</dd>
              <dt className="text-muted-foreground">Availability</dt><dd className="font-medium capitalize text-foreground">{availability}</dd>
            </dl>
          </section>
          <div className="border-t border-border">
            {[
              { label: 'Delivery', text: product.data.deliveryTerms },
              { label: 'Returns', text: product.data.returnTerms },
              { label: 'Additional fees', text: product.data.additionalFees },
            ].map((item) => (
              <details key={item.label} className="group border-b border-border">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
                  {item.label}
                  <span aria-hidden="true" className="text-lg text-muted-foreground transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
              </details>
            ))}
          </div>
          {product.data.authenticityDetails && <div className="border-t border-border py-5 text-sm leading-relaxed"><h2 className="font-medium text-foreground">Supporting documents</h2><p className="mt-2 text-muted-foreground">{product.data.authenticityDetails}</p></div>}
          <WhatYouReceive inclusions={inclusions} />
          {availability === 'available' && (checkoutDisabledReason || !priceLabel) ? (
            <p role="status" className="mt-2 border border-border bg-card px-4 py-3 text-sm text-muted-foreground">{checkoutDisabledReason ?? 'Please enquire for price and availability.'}</p>
          ) : availability === 'available' ? (
            <BuyNow slug={product.slug} priceLabel={priceLabel ?? ''} />
          ) : (
            <p role="status" className="mt-2 border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
              {availability === 'sold' ? 'This piece has been sold.' : 'This piece is currently reserved. Check back shortly or contact us.'}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={`/contact?item=${product.slug}`} className="inline-flex min-h-11 items-center justify-center gap-2 border border-border px-5 text-sm text-foreground hover:border-primary"><Mail aria-hidden="true" size={16} /> Enquire</Link>
            <a href={company.phoneHref} className="inline-flex min-h-11 items-center justify-center gap-2 border border-border px-5 text-sm text-foreground hover:border-primary"><Phone aria-hidden="true" size={16} /> Call</a>
            <a href={whatsappHref(`Hello Chrono Luxe, I am asking about: ${product.title}`)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 border border-border px-5 text-sm text-foreground hover:border-primary"><MessageCircle aria-hidden="true" size={16} /> WhatsApp<span className="sr-only"> (opens in a new tab)</span></a>
          </div>
          <div className="mt-3"><ProductShareSave slug={product.slug} title={product.title} /></div>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Offered at auction. Delivery within Dubai. Each piece is unique.</p>
        </div>
      </div>
    </main>
  )
}
