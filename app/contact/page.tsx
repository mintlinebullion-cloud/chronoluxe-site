import type { Metadata } from 'next'
import { ContactDetails } from '@/components/contact-details'
import { EnquiryForm } from '@/components/enquiry-form'
import { isAuctionDate } from '@/lib/auction-schedule'
import { company } from '@/lib/company'
import { SLUG_PATTERN, getProductEntry } from '@/lib/listings'
import { isImportedLot } from '@/lib/imported-lots'

export const metadata: Metadata = {
  title: 'Contact Chrono Luxe',
  description: 'Contact the Chrono Luxe team in Al Mateena, Dubai by phone, WhatsApp, email or the enquiry form. Ask about a piece or register interest in an auction.',
  alternates: { canonical: '/contact' },
}

function formatAuctionDate(isoDate: string) {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`))
}

export default async function ContactPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  const auctionParam = typeof params.auction === 'string' ? params.auction : ''
  const itemParam = typeof params.item === 'string' ? params.item : ''

  const auction = /^\d{4}-\d{2}-\d{2}$/.test(auctionParam) && isAuctionDate(auctionParam) ? { isoDate: auctionParam, label: formatAuctionDate(auctionParam) } : null

  let listing: { slug: string; title: string } | null = null
  if (SLUG_PATTERN.test(itemParam) && isImportedLot(itemParam)) {
    const product = await getProductEntry(itemParam)
    if (product?.data.status === 'published') listing = { slug: product.slug, title: product.title }
  }

  return (
    <main id="main-content">
      <section className="bg-primary text-primary-foreground">
        <div className="site-container flex flex-col gap-4 py-14 sm:py-20">
          <p className="text-xs uppercase tracking-[0.22em] text-accent">Speak with the team</p>
          <h1 className="text-balance font-serif text-4xl leading-tight sm:text-5xl">Contact Chrono Luxe</h1>
          <p className="max-w-2xl text-pretty text-base leading-relaxed text-primary-foreground/80">
            Ask about a piece, request its documents or register interest in an auction. We reply by email or phone, and confirm any terms in writing.
          </p>
        </div>
      </section>

      <div className="site-container grid gap-12 py-12 sm:py-16 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <aside aria-labelledby="details-title" className="flex flex-col gap-6">
          <h2 id="details-title" className="font-serif text-2xl text-foreground">Reach us directly</h2>
          <ContactDetails />
        </aside>
        <section aria-labelledby="form-title" className="flex flex-col gap-6">
          <h2 id="form-title" className="font-serif text-2xl text-foreground">{auction ? 'Register interest' : 'Send an enquiry'}</h2>
          <EnquiryForm kind="contact" listing={listing} auction={auction} fallbackEmail={company.email} />
        </section>
      </div>
    </main>
  )
}
