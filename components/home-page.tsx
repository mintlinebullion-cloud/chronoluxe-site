import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { SitePage } from '@/lib/cms'

export function HomePage({ page, categories }: { page: SitePage; categories: SitePage[] }) {
  return (
    <main>
      <section className="hero-section bg-primary text-primary-foreground">
        <Image
          src="/chronoluxe-hero.png"
          alt="Unbranded mechanical wristwatch photographed against midnight-blue velvet"
          fill
          priority
          sizes="100vw"
          className="hero-image object-cover"
        />
        <div className="hero-shade" aria-hidden="true" />
        <div className="site-container hero-content relative z-10 flex min-h-[540px] items-center py-16 sm:min-h-[640px] lg:min-h-[700px]">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">{page.data.eyebrow ?? 'Dubai · United Arab Emirates'}</p>
            <h1 className="mt-6 max-w-xl text-balance font-sans text-5xl font-medium leading-[1.04] tracking-[-0.045em] sm:text-6xl lg:text-7xl">{page.title}</h1>
            <p className="mt-6 max-w-lg text-pretty text-base leading-relaxed text-primary-foreground/80 sm:text-lg">{page.description}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/watches" className="inline-flex min-h-12 items-center gap-3 bg-accent px-5 text-sm font-medium text-accent-foreground transition-colors hover:bg-background">
                Explore the collection <ArrowRight aria-hidden="true" size={16} />
              </Link>
              <Link href="/contact" className="inline-flex min-h-12 items-center border border-primary-foreground/45 px-5 text-sm text-primary-foreground transition-colors hover:bg-primary-foreground/10">
                Speak with our team
              </Link>
            </div>
            <div className="mt-10 max-w-xl border-l border-accent/70 pl-4 text-sm leading-relaxed text-primary-foreground/70">
              Product availability and terms are confirmed directly before any purchase. No unverified inventory is shown.
            </div>
          </div>
        </div>
      </section>

      <section className="site-container py-16 sm:py-20 lg:py-24" aria-labelledby="collections-title">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.17em] text-muted-foreground">The house</p>
            <h2 id="collections-title" className="mt-3 text-balance text-3xl font-medium tracking-[-0.035em] text-foreground sm:text-4xl">Explore by collection</h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">Browse published pieces, or contact us for current availability and item-specific details.</p>
        </div>
        <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <Link key={category.slug} href={`/${category.slug}`} className="group flex min-h-48 flex-col justify-between border border-border bg-card p-6 transition-colors hover:border-accent sm:min-h-56">
              <span className="font-mono text-xs text-muted-foreground">COLLECTION</span>
              <span>
                <span className="block text-xl font-medium tracking-tight text-foreground">{category.title}</span>
                <span className="mt-2 block line-clamp-2 text-sm leading-relaxed text-muted-foreground">{category.description}</span>
                <span className="mt-5 inline-flex items-center gap-2 text-sm text-foreground">Discover <ArrowRight aria-hidden="true" size={15} className="transition-transform group-hover:translate-x-1" /></span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-muted/50">
        <div className="site-container grid gap-10 py-14 sm:grid-cols-3 sm:gap-8 sm:py-16">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">Clear listings</span>
            <h2 className="mt-3 text-lg font-medium text-foreground">Details before decisions</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">A listing should state the item condition, AED price, availability, delivery terms and any supporting documents.</p>
          </div>
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">Direct contact</span>
            <h2 className="mt-3 text-lg font-medium text-foreground">A local team in Dubai</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Ask our team about a specific piece and request its terms in writing before making a purchase decision.</p>
          </div>
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">Company details</span>
            <h2 className="mt-3 text-lg font-medium text-foreground">Know who you are contacting</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Chrono Lux for Auctions Organizing is a licensed sole establishment in Dubai, licence no. 1582747. See the full <Link href="/company" className="underline underline-offset-4">company details</Link>.</p>
          </div>
        </div>
      </section>

      <section className="site-container py-16 sm:py-20">
        <div className="flex flex-col gap-6 border-b border-border pb-10 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.17em] text-muted-foreground">Enquiries</p>
            <h2 className="mt-3 text-balance text-3xl font-medium tracking-[-0.035em] text-foreground sm:text-4xl">Looking for a specific piece?</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Tell us what you are looking for. We will confirm availability, documentation and the applicable terms directly.</p>
          </div>
          <Link href="/contact" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-3 border border-primary px-5 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
            Contact Chrono Luxe <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </section>
    </main>
  )
}
