import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Content } from 'v0-cms/react'
import { START_TIME_PENDING, type AuctionDate } from '@/lib/auction-schedule'
import { company } from '@/lib/company'
import type { SitePage } from '@/lib/cms'

const statusLabel = { upcoming: 'Upcoming', live: 'Live', closed: 'Closed' } as const

const steps = [
  { title: 'Register your interest', text: 'Choose a date and send us your details. No payment is taken on this website.' },
  { title: 'Receive the terms in writing', text: 'We confirm the lots, start time, fees, payment and delivery terms before the event.' },
  { title: 'Take part on the day', text: 'Participation follows the written terms you accepted. Browsing this page never places a bid.' },
]

const SITE_URL = 'https://chronoluxe.ae'

/** Event data for the next three dates only. It describes an online event and makes no claim of live bidding. */
function eventJsonLd(dates: AuctionDate[]) {
  return dates.slice(0, 3).map((date) => ({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: `Chrono Luxe online auction, ${date.weekday} ${date.dateLabel}`,
    startDate: date.startsAt ?? date.isoDate,
    ...(date.endsAt ? { endDate: date.endsAt } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    location: { '@type': 'VirtualLocation', url: `${SITE_URL}/auctions/${date.isoDate}` },
    organizer: { '@type': 'Organization', name: company.legalName, url: SITE_URL },
    description: 'Online auction held in Dubai time. Register your interest; terms are confirmed in writing.',
  }))
}

export function AuctionDatesPage({ page, dates, hasLots }: { page: SitePage; dates: AuctionDate[]; hasLots: boolean }) {
  return (
    <main id="main" className="min-h-[70vh]">
      {hasLots && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(eventJsonLd(dates)).replace(/</g, '\\u003c') }} />
      )}
      <section className="bg-primary text-primary-foreground">
        <div className="site-container flex flex-col gap-5 py-14 sm:py-20">
          <p className="text-xs uppercase tracking-[0.24em] text-accent">{page.data.eyebrow ?? 'Online auctions'}</p>
          <h1 className="text-balance font-serif text-5xl leading-none sm:text-6xl">Auction dates</h1>
          <p className="max-w-xl text-pretty text-base leading-relaxed text-primary-foreground/75">
            Every Monday and Thursday, 8:00 PM to 10:00 PM Dubai time. Registration is by enquiry: choose a date, send us a message and we confirm the details in writing.
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link href="/auctions/how-it-works" className="inline-flex min-h-11 items-center gap-2 text-primary-foreground underline-offset-4 hover:underline">
              How our auctions work <ArrowRight aria-hidden="true" size={16} />
            </Link>
            <Link href="/auctions/faq" className="inline-flex min-h-11 items-center gap-2 text-primary-foreground underline-offset-4 hover:underline">
              Auction FAQ <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="dates-title" className="site-container py-12 sm:py-16">
        <h2 id="dates-title" className="sr-only">Upcoming dates</h2>
        {!hasLots && dates.length > 0 && (
          <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
            Lots are announced before each auction. No lots have been announced for the dates below yet.
          </p>
        )}
        {dates.length > 0 ? (
          <ol className="flex flex-col border-t border-border">
            {dates.map((date) => (
              <li key={date.isoDate} className="flex flex-col gap-4 border-b border-border py-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1">
                  <p className="text-xs uppercase tracking-[0.22em] text-accent-ink">{date.weekday}</p>
                  <p className="font-serif text-2xl text-foreground">
                    <time dateTime={date.startsAt ?? date.isoDate}>{date.dateLabel}</time>
                  </p>
                  <p className="text-sm leading-relaxed text-muted-foreground">{date.timeLabel ?? START_TIME_PENDING}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-sm border border-border px-2 py-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    {hasLots ? statusLabel[date.status] : 'Lots to be announced'}
                  </span>
                  {hasLots && (
                    <Link
                      href={`/auctions/${date.isoDate}`}
                      className="inline-flex min-h-11 items-center rounded-sm border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      View lots <span className="sr-only">for {date.dateLabel}</span>
                    </Link>
                  )}
                  {date.status !== 'closed' && (
                    <Link
                      href={`/contact?auction=${date.isoDate}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      Register interest <span className="sr-only">for {date.dateLabel}</span>
                      <ArrowRight aria-hidden="true" size={16} />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-sm bg-muted px-6 py-12 text-center text-sm text-muted-foreground">
            New dates are being scheduled. Contact us to be told when they are confirmed.
          </p>
        )}
      </section>

      <section aria-labelledby="how-title" className="border-t border-border bg-muted">
        <div className="site-container flex flex-col gap-8 py-12 sm:py-16">
          <h2 id="how-title" className="text-balance font-serif text-3xl text-foreground sm:text-4xl">How it works</h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="flex flex-col gap-2">
                <p className="text-sm text-accent-ink">Step {index + 1}</p>
                <h3 className="font-serif text-xl text-foreground">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
          <Link href="/auctions/how-it-works" className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-foreground underline-offset-4 hover:underline">
            Full terms and rules <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </section>

      {page.body && (
        <section className="site-container py-12">
          <div className="cms-prose max-w-3xl">
            <Content markdown={page.body} />
          </div>
        </section>
      )}
    </main>
  )
}
