import Image from 'next/image'
import Link from 'next/link'
import { Testimonials } from '@/components/home/testimonials'
import { ArrowRight } from 'lucide-react'
import { ProductCard } from '@/components/product-card'
import { NextAuctions } from '@/components/home/next-auctions'
import type { CollectionItem } from '@/components/collection-page'
import type { AuctionDate } from '@/lib/auction-schedule'
import type { SitePage } from '@/lib/cms'
import { company } from '@/lib/company'

export type HomeArrival = Pick<CollectionItem, 'product' | 'photo' | 'enquiryOnly'>
export type HomeBrand = { name: string; count: number; href: string }
export type HomeCategory = { page: SitePage; count: number }

const sectionEyebrow = 'text-xs uppercase tracking-[0.22em] text-accent-ink'
const sectionTitle = 'text-balance font-serif text-4xl leading-tight text-foreground sm:text-5xl'

function TrustBar() {
  const items = [
    {
      title: company.licenceNumber ? `Licence no. ${company.licenceNumber}` : company.legalName,
      body: 'Registered company details',
      href: '/company',
    },
    { title: 'A team in Dubai', body: company.address, href: '/contact' },
    { title: 'Terms in writing', body: 'Condition, price and delivery confirmed before you pay', href: '/terms' },
  ]
  return (
    <section aria-label="Why buy from Chrono Luxe" className="border-b border-border bg-card">
      <ul className="site-container grid sm:grid-cols-3">
        {items.map((item) => (
          <li key={item.title} className="border-b border-border last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
            <Link
              href={item.href}
              className="flex min-h-24 flex-col justify-center gap-1 py-5 transition-colors hover:text-accent-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-ink sm:px-6 sm:first:pl-0"
            >
              <span className="font-serif text-xl leading-snug text-foreground">{item.title}</span>
              <span className="text-sm leading-relaxed text-muted-foreground">{item.body}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ShopByCategory({ categories }: { categories: HomeCategory[] }) {
  if (categories.length === 0) return null
  return (
    <section aria-labelledby="categories-title" className="site-container py-16 sm:py-20">
      <div className="reveal flex flex-col gap-3">
        <p className={sectionEyebrow}>Collections</p>
        <h2 id="categories-title" className={sectionTitle}>Shop by category</h2>
      </div>
      <ul className="mt-10 grid border-t border-border sm:grid-cols-3">
        {categories.map(({ page, count }) => (
          <li key={page.slug} className="reveal border-b border-border sm:border-r sm:last:border-r-0">
            <Link
              href={`/${page.slug}`}
              className="group flex min-h-32 items-end justify-between gap-4 py-6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-ink sm:px-6 sm:first:pl-0"
            >
              <span className="flex flex-col gap-1">
                <span className="font-serif text-3xl text-foreground">{page.title}</span>
                <span className="text-sm text-muted-foreground">{count} {count === 1 ? 'piece' : 'pieces'}</span>
              </span>
              <ArrowRight aria-hidden="true" size={20} className="mb-1 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-accent-ink" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ShopByBrand({ brands }: { brands: HomeBrand[] }) {
  if (brands.length === 0) return null
  return (
    <section aria-labelledby="brands-title" className="bg-muted">
      <div className="site-container py-16 sm:py-20">
        <div className="reveal flex flex-col gap-3">
          <p className={sectionEyebrow}>Houses</p>
          <h2 id="brands-title" className={sectionTitle}>Shop by brand</h2>
        </div>
        <ul className="mt-10 flex flex-wrap gap-3">
          {brands.map((brand) => (
            <li key={brand.name} className="reveal">
              <Link
                href={brand.href}
                className="inline-flex min-h-11 items-center gap-3 rounded-sm border border-foreground/15 bg-card px-4 text-sm text-foreground transition-colors hover:border-accent-ink hover:text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
              >
                <span className="font-medium">{brand.name}</span>
                <span className="text-muted-foreground">{brand.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function NewArrivals({ arrivals }: { arrivals: HomeArrival[] }) {
  if (arrivals.length === 0) return null
  return (
    <section className="site-container py-16 sm:py-24" aria-labelledby="arrivals-title">
      <div className="reveal flex items-end justify-between gap-6">
        <div className="flex flex-col gap-3">
          <p className={sectionEyebrow}>New arrivals</p>
          <h2 id="arrivals-title" className={sectionTitle}>Recently added</h2>
        </div>
        <Link href="/watches" className="hidden min-h-11 items-center gap-2 text-sm text-foreground underline-offset-4 hover:underline sm:inline-flex">
          View all <ArrowRight aria-hidden="true" size={15} />
        </Link>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3">
        {arrivals.map(({ product, photo, enquiryOnly }) => (
          <div key={product.slug} className="reveal">
            <ProductCard product={product} photo={photo} enquiryOnly={enquiryOnly} />
          </div>
        ))}
      </div>
    </section>
  )
}

export function HomePage({
  page,
  categories,
  brands,
  arrivals,
  auctions,
  hasLots,
}: {
  page: SitePage
  categories: HomeCategory[]
  brands: HomeBrand[]
  arrivals: HomeArrival[]
  auctions: AuctionDate[]
  hasLots: boolean
}) {
  return (
    <main id="main-content">
      <section className="hero-section bg-primary text-primary-foreground">
        <Image
          src="/chronoluxe-hero.png"
          alt="Mechanical wristwatch photographed against midnight-blue velvet"
          fill
          priority
          sizes="100vw"
          className="hero-image object-cover"
        />
        <div className="hero-shade" aria-hidden="true" />
        <div className="site-container relative z-10 flex min-h-[520px] items-end py-14 sm:min-h-[600px] sm:items-center lg:min-h-[680px]">
          <div className="hero-copy flex max-w-xl flex-col gap-5">
            <p className="text-xs uppercase tracking-[0.28em] text-accent">{page.data.eyebrow ?? 'Dubai · United Arab Emirates'}</p>
            <h1 className="text-balance font-serif text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">{page.title}</h1>
            {page.description && <p className="max-w-md text-pretty text-base leading-relaxed text-primary-foreground/80 sm:text-lg">{page.description}</p>}
            <div className="mt-2 flex flex-wrap gap-3">
              <Link href="/watches" className="inline-flex min-h-12 items-center gap-3 rounded-sm bg-accent px-6 text-sm font-medium text-primary transition-colors hover:bg-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
                Explore watches <ArrowRight aria-hidden="true" size={16} />
              </Link>
              <Link href="/auctions" className="inline-flex min-h-12 items-center rounded-sm border border-primary-foreground/40 px-6 text-sm text-primary-foreground transition-colors hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
                Auction dates
              </Link>
            </div>
          </div>
        </div>
      </section>

      <TrustBar />
      <NextAuctions dates={auctions} hasLots={hasLots} />
      <ShopByCategory categories={categories} />
      <ShopByBrand brands={brands} />
      <NewArrivals arrivals={arrivals} />
      <Testimonials />

      <section className="border-t border-border">
        <div className="site-container flex flex-col items-start gap-6 py-16 sm:flex-row sm:items-end sm:justify-between sm:py-20">
          <div className="reveal flex max-w-2xl flex-col gap-4">
            <h2 className={sectionTitle}>Looking for a specific piece?</h2>
            <p className="text-base leading-relaxed text-muted-foreground">Tell us the brand, model or reference. We confirm availability, documents and terms in writing.</p>
          </div>
          <Link href="/contact" className="inline-flex min-h-12 shrink-0 items-center gap-3 rounded-sm bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-ink">
            Contact Chrono Luxe <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </section>
    </main>
  )
}
