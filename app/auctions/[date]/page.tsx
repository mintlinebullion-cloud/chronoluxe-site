import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { getPublicLots } from '@/lib/auction-lots'
import { START_TIME_PENDING, describeAuctionDate, getUpcomingAuctions, isAuctionDate } from '@/lib/auction-schedule'
import { formatAED } from '@/lib/format'

type Params = Promise<{ date: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { date } = await params
  const described = isAuctionDate(date) ? describeAuctionDate(date) : null
  if (!described) return { title: 'Auction not found' }
  return {
    title: `Auction lots, ${described.weekday} ${described.dateLabel}`,
    description: `Lot catalogue for the Chrono Luxe online auction on ${described.weekday} ${described.dateLabel}, Dubai time. Estimates in AED with condition reports.`,
    alternates: { canonical: `/auctions/${date}` },
  }
}

export default async function AuctionLotsPage({ params }: { params: Params }) {
  const { date } = await params
  if (!isAuctionDate(date)) notFound()
  const described = describeAuctionDate(date)
  if (!described) notFound()

  const scheduled = getUpcomingAuctions(6).find((entry) => entry.isoDate === date)
  const lots = await getPublicLots(date).catch((error) => {
    console.error('Lot lookup failed', error)
    return []
  })

  return (
    <main id="main" className="min-h-[70vh]">
      <section className="bg-primary text-primary-foreground">
        <div className="site-container flex flex-col gap-5 py-12 sm:py-16">
          <Link href="/auctions" className="inline-flex min-h-11 w-fit items-center gap-2 text-sm text-primary-foreground/75 hover:text-primary-foreground">
            <ArrowLeft aria-hidden="true" size={16} /> All auction dates
          </Link>
          <p className="text-xs uppercase tracking-[0.24em] text-accent">{described.weekday} · Online · Dubai time</p>
          <h1 className="text-balance font-serif text-4xl leading-tight sm:text-5xl">
            Lots for <time dateTime={date}>{described.dateLabel}</time>
          </h1>
          <p className="text-sm leading-relaxed text-primary-foreground/75">{scheduled?.timeLabel ?? START_TIME_PENDING}</p>
          {scheduled && scheduled.status !== 'closed' && (
            <Link
              href={`/contact?auction=${date}`}
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-sm bg-accent px-5 text-sm font-medium text-accent-foreground hover:bg-accent/90"
            >
              Register interest <ArrowRight aria-hidden="true" size={16} />
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="lots-title" className="site-container py-12 sm:py-16">
        <h2 id="lots-title" className="sr-only">Lots</h2>
        {lots.length === 0 ? (
          <p className="rounded-sm bg-muted px-6 py-12 text-center text-sm leading-relaxed text-muted-foreground">
            Lots are announced before each auction.
          </p>
        ) : (
          <ol className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {lots.map((lot) => (
              <li key={lot.id}>
                <article className="flex flex-col gap-4">
                  <div className="relative aspect-square overflow-hidden rounded-sm bg-muted">
                    <Image
                      src={lot.photo.src}
                      alt={lot.photo.alt}
                      width={lot.photo.width}
                      height={lot.photo.height}
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="size-full object-cover"
                      unoptimized
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <p className="text-xs uppercase tracking-[0.2em] text-accent-ink">Lot {lot.lotNumber} · {lot.brand}</p>
                    <h3 className="font-serif text-xl text-foreground">{lot.model}</h3>
                    {lot.reference && <p className="text-sm text-muted-foreground">Ref. {lot.reference}</p>}
                  </div>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-border pt-4 text-sm">
                    <dt className="text-muted-foreground">Estimate</dt>
                    <dd className="text-foreground">{formatAED(lot.estimateLowAED)} to {formatAED(lot.estimateHighAED)}</dd>
                    <dt className="text-muted-foreground">Condition</dt>
                    <dd className="text-foreground">{lot.condition}</dd>
                    {lot.documents && (
                      <>
                        <dt className="text-muted-foreground">Documents</dt>
                        <dd className="text-foreground">{lot.documents}</dd>
                      </>
                    )}
                  </dl>
                  <details className="group border-t border-border pt-3">
                    <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-foreground">Condition report</summary>
                    <p className="whitespace-pre-line pb-2 text-sm leading-relaxed text-muted-foreground">{lot.conditionReport}</p>
                  </details>
                </article>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-10 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Estimates are a guide only. This website does not take bids. Read{' '}
          <Link href="/auctions/how-it-works" className="text-foreground underline underline-offset-4">how our auctions work</Link>{' '}
          and the <Link href="/auctions/faq" className="text-foreground underline underline-offset-4">auction FAQ</Link>.
        </p>
      </section>
    </main>
  )
}
