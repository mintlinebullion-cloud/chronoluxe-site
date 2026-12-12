import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { AuctionCountdown } from '@/components/home/auction-countdown'
import { START_TIME_PENDING, type AuctionDate } from '@/lib/auction-schedule'

const statusLabel = { upcoming: 'Upcoming', live: 'Live', closed: 'Closed' } as const

export function NextAuctions({ dates, hasLots }: { dates: AuctionDate[]; hasLots: boolean }) {
  if (dates.length === 0) return null
  const next = dates[0]

  return (
    <section aria-labelledby="next-auctions-title" className="bg-primary text-primary-foreground">
      <div className="site-container flex flex-col gap-10 py-14 sm:py-16 lg:flex-row lg:items-start lg:justify-between lg:gap-16">
        <div className="reveal flex max-w-sm flex-col gap-4">
          <p className="text-xs uppercase tracking-[0.24em] text-accent">Online auctions</p>
          <h2 id="next-auctions-title" className="text-balance font-serif text-4xl leading-tight">Next auctions</h2>
          <p className="text-pretty text-sm leading-relaxed text-primary-foreground/75">
            Every Monday and Thursday, 8:00 PM to 10:00 PM Dubai time. Registration is by enquiry, and we confirm the details in writing.
          </p>
          {!hasLots && <p className="text-pretty text-sm leading-relaxed text-primary-foreground">Lots are announced before each auction.</p>}
          {hasLots && next.startsAt && next.status === 'upcoming' ? (
            <div className="mt-2 flex flex-col gap-3">
              <p className="text-xs uppercase tracking-[0.16em] text-primary-foreground/60">Starts in</p>
              <AuctionCountdown target={next.startsAt} />
            </div>
          ) : null}
          <Link
            href="/auctions"
            className="mt-2 inline-flex min-h-11 w-fit items-center gap-2 text-sm text-primary-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            All auction dates <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>

        <ol className="flex flex-1 flex-col lg:max-w-2xl">
          {dates.map((date) => (
            <li key={date.isoDate} className="reveal flex flex-col gap-4 border-t border-primary-foreground/15 py-6 last:border-b sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <div className="flex flex-col gap-1">
                <p className="text-xs uppercase tracking-[0.18em] text-accent">{date.weekday}</p>
                <p className="font-serif text-2xl leading-snug">
                  <time dateTime={date.startsAt ?? date.isoDate}>{date.dateLabel}</time>
                </p>
                <p className="text-sm leading-relaxed text-primary-foreground/70">{date.timeLabel ?? START_TIME_PENDING}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="rounded-sm border border-primary-foreground/30 px-2.5 py-1 text-xs uppercase tracking-[0.14em] text-primary-foreground/85">
                  {hasLots ? statusLabel[date.status] : 'Lots to be announced'}
                </span>
                <Link
                  href={`/contact?auction=${date.isoDate}`}
                  className="inline-flex min-h-11 items-center rounded-sm bg-accent px-5 text-sm font-medium text-primary transition-colors hover:bg-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  Register interest
                  <span className="sr-only">{` for ${date.weekday} ${date.dateLabel}`}</span>
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
