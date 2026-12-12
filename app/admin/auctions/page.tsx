import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { LotForm } from '@/components/admin/lot-form'
import { isAdminRequest } from '@/lib/admin-guard'
import { getEligibleLotListings, getLotRows } from '@/lib/auction-lots'
import { getUpcomingAuctions } from '@/lib/auction-schedule'
import { formatAED } from '@/lib/format'
import { removeLot } from './actions'

export const metadata: Metadata = {
  title: 'Auction lots | Admin',
  robots: { index: false, follow: false },
}

export default async function AdminAuctionsPage() {
  await connection()
  if (!(await isAdminRequest())) notFound()

  const dates = getUpcomingAuctions(6)
  const [listings, lotsByDate] = await Promise.all([
    getEligibleLotListings(),
    Promise.all(dates.map(async (date) => ({ date, lots: await getLotRows(date.isoDate) }))),
  ])

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-5 py-10">
      <header className="flex flex-col gap-2 border-b border-border pb-6">
        <nav aria-label="Admin" className="flex gap-4 font-mono text-xs uppercase tracking-widest text-muted-foreground">
          <Link href="/admin/listings" className="hover:text-foreground">Listings</Link>
          <span className="text-foreground">Auctions</span>
        </nav>
        <h1 className="text-2xl font-medium text-foreground">Auction lots</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Add lots to the next six auction dates. Only listings with a condition and a permitted photo can be added. Lots are shown on the public catalogue; no bids are taken on the website.
        </p>
      </header>

      <LotForm
        dates={dates.map((date) => ({ value: date.isoDate, label: `${date.weekday} ${date.dateLabel}` }))}
        listings={listings.map((listing) => ({ value: listing.slug, label: listing.label }))}
      />

      {lotsByDate.map(({ date, lots }) => (
        <section key={date.isoDate} aria-labelledby={`d-${date.isoDate}`} className="flex flex-col gap-3">
          <h2 id={`d-${date.isoDate}`} className="text-lg font-medium text-foreground">
            {date.weekday} {date.dateLabel} <span className="text-sm text-muted-foreground">({lots.length} lots)</span>
          </h2>
          {lots.length > 0 && (
            <ul className="flex flex-col divide-y divide-border rounded-sm border border-border bg-card">
              {lots.map((lot) => (
                <li key={lot.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span>Lot {lot.lotNumber} · {lot.listingSlug} · {formatAED(lot.estimateLowAED)} to {formatAED(lot.estimateHighAED)}</span>
                  <form action={removeLot}>
                    <input type="hidden" name="id" value={lot.id} />
                    <input type="hidden" name="auctionDate" value={date.isoDate} />
                    <button type="submit" className="min-h-11 px-3 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">Remove</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </main>
  )
}
