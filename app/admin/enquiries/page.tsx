import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { desc } from 'drizzle-orm'
import { isAdminRequest } from '@/lib/admin-guard'
import { db } from '@/lib/db'
import { enquiries } from '@/lib/db/schema'

export const metadata: Metadata = {
  title: 'Enquiries | Admin',
  robots: { index: false, follow: false },
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' })

export default async function AdminEnquiriesPage() {
  await connection()
  if (!(await isAdminRequest())) notFound()

  const rows = await db.select().from(enquiries).orderBy(desc(enquiries.createdAt), desc(enquiries.id)).limit(200)

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-5 py-10">
      <header className="flex flex-col gap-2 border-b border-border pb-6">
        <Link href="/admin/listings" className="text-sm text-muted-foreground hover:text-foreground">Listings</Link>
        <h1 className="font-serif text-3xl text-foreground">Enquiries</h1>
        <p className="text-sm text-muted-foreground">Contact, auction-interest and consignment enquiries, newest first. Times are Dubai time.</p>
      </header>

      {rows.length === 0 ? (
        <p className="border border-border bg-card p-6 text-sm text-muted-foreground">No enquiries yet.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map((row) => {
            const details = row.details ?? {}
            return (
              <li key={row.id} className="flex flex-col gap-3 border border-border bg-card p-5">
                <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.15em] text-muted-foreground">
                  <span className="rounded-sm border border-border px-2 py-1 text-foreground">{row.kind === 'consign' ? 'Consignment' : row.auctionDate ? 'Auction interest' : 'Contact'}</span>
                  <time dateTime={row.createdAt.toISOString()}>{dateFormat.format(row.createdAt)}</time>
                  <span>#{row.id}</span>
                </div>
                <div className="flex flex-col gap-1 text-sm">
                  <p className="font-medium text-foreground">{row.name}</p>
                  <p className="flex flex-wrap gap-x-4 gap-y-1">
                    <a href={`mailto:${row.email}`} className="break-all text-foreground underline underline-offset-4">{row.email}</a>
                    {row.phone && <a href={`tel:${row.phone.replace(/[^\d+]/g, '')}`} className="text-foreground underline underline-offset-4">{row.phone}</a>}
                  </p>
                </div>
                {(row.listingSlug || row.auctionDate || Object.keys(details).length > 0) && (
                  <dl className="grid gap-2 text-sm sm:grid-cols-2">
                    {row.listingSlug && <div><dt className="text-muted-foreground">Listing</dt><dd><Link href={`/product/${row.listingSlug}`} className="text-foreground underline underline-offset-4">{row.listingSlug}</Link></dd></div>}
                    {row.auctionDate && <div><dt className="text-muted-foreground">Auction date</dt><dd className="text-foreground">{row.auctionDate}</dd></div>}
                    {Object.entries(details).map(([key, value]) =>
                      value === null || value === '' ? null : (
                        <div key={key}><dt className="text-muted-foreground">{key === 'expectedPriceAED' ? 'Expected price (AED)' : key.charAt(0).toUpperCase() + key.slice(1)}</dt><dd className="text-foreground">{String(value)}</dd></div>
                      ),
                    )}
                  </dl>
                )}
                {row.message && <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">{row.message}</p>}
                {row.photoPathnames.length > 0 && (
                  <ul className="flex flex-wrap gap-3">
                    {row.photoPathnames.map((_, index) => (
                      <li key={index}>
                        <a href={`/admin/enquiries/photo/${row.id}/${index}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-sm border border-border px-3 text-sm text-foreground hover:border-primary">
                          Photo {index + 1}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
