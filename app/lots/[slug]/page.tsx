import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { formatAED } from '@/lib/format'
import { getPublicImportedLot, validPrice } from '@/lib/public-lots'

type Params = Promise<{ slug: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const lot = await getPublicImportedLot((await params).slug)
  if (!lot) return { title: 'Lot not found', robots: { index: false } }
  const name = [lot.brand, lot.model, lot.reference].filter(Boolean).join(' ')
  return {
    title: `Lot ${lot.lotNo}: ${name}`,
    description: `${name}, condition: ${lot.condition}. Online auction every Monday and Thursday, 8:00 PM to 10:00 PM Dubai time. Register your interest by enquiry.`,
    alternates: { canonical: `/lots/${lot.slug}` },
  }
}

export default async function LotPage({ params }: { params: Params }) {
  const lot = await getPublicImportedLot((await params).slug)
  if (!lot) notFound()

  const name = [lot.brand, lot.model].join(' ')
  const price = validPrice(lot.startingBidAED)
  const [main, ...rest] = lot.photos

  return (
    <main id="main" className="site-container flex flex-col gap-8 py-10 sm:py-14">
      <Link href="/auctions" className="inline-flex min-h-11 w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" size={16} /> Auctions
      </Link>

      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="flex flex-col gap-3 lg:w-3/5">
          <Image src={main.src} alt={main.alt} width={main.width} height={main.height} priority className="h-auto w-full rounded-sm bg-muted object-cover" />
          {rest.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {rest.map((photo) => (
                <Image key={photo.id} src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} className="h-auto w-full rounded-sm bg-muted object-cover" />
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5 lg:w-2/5">
          <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Lot {lot.lotNo} · {lot.category}</p>
          <h1 className="text-balance font-serif text-3xl leading-tight text-foreground sm:text-4xl">{name}</h1>
          <dl className="flex flex-col gap-2 text-sm">
            {lot.reference && (
              <div className="flex justify-between gap-4 border-b border-border pb-2">
                <dt className="text-muted-foreground">Reference</dt>
                <dd className="text-foreground">{lot.reference}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4 border-b border-border pb-2">
              <dt className="text-muted-foreground">Condition</dt>
              <dd className="text-foreground">{lot.condition}</dd>
            </div>
            {price !== null && (
              <div className="flex justify-between gap-4 border-b border-border pb-2">
                <dt className="text-muted-foreground">Opening bid</dt>
                <dd className="text-foreground">{formatAED(price)}</dd>
              </div>
            )}
          </dl>
          <p className="text-sm text-foreground">{lot.boxAndPapers ? 'Complete with original box and papers' : 'Not a complete box-and-papers set. Ask us what is included.'}</p>
          {lot.publicNotes && <p className="text-sm leading-relaxed text-foreground">{lot.publicNotes}</p>}
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            Online auctions every Monday and Thursday, 8:00 PM to 10:00 PM Dubai time. To take part, register your interest by enquiry. Dates, rules, fees and payment terms are published before each event. The winning bidder pays by bank transfer using the details on the written invoice.
          </p>
          <Link
            href={`/contact?lot=${encodeURIComponent(lot.slug)}`}
            className="inline-flex min-h-11 w-fit items-center rounded-sm bg-primary px-6 text-sm text-primary-foreground"
          >
            Enquire
          </Link>
        </div>
      </div>
    </main>
  )
}
