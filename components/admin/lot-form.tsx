'use client'

import { useActionState } from 'react'
import { addLot, type LotFormState } from '@/app/admin/auctions/actions'

type Option = { value: string; label: string }

const field = 'min-h-11 rounded-sm border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring'

export function LotForm({ dates, listings }: { dates: Option[]; listings: Option[] }) {
  const [state, action, pending] = useActionState<LotFormState, FormData>(addLot, { status: 'idle' })

  if (listings.length === 0) {
    return (
      <p className="rounded-sm bg-muted p-4 text-sm leading-relaxed text-muted-foreground">
        No listing can be a lot yet. A lot needs a condition and at least one photo with a recorded permission. Set these in Listings first.
      </p>
    )
  }

  return (
    <form action={action} className="grid gap-4 rounded-sm border border-border bg-card p-5 md:grid-cols-2">
      <label className="flex flex-col gap-1 text-sm">
        Auction date
        <select name="auctionDate" required className={field}>
          {dates.map((date) => <option key={date.value} value={date.value}>{date.label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Listing (condition and permitted photo set)
        <select name="listingSlug" required className={field}>
          {listings.map((listing) => <option key={listing.value} value={listing.value}>{listing.label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Lot number
        <input name="lotNumber" inputMode="numeric" pattern="\d{1,4}" required className={field} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Low estimate (AED)
          <input name="estimateLowAED" inputMode="numeric" pattern="\d{1,9}" required className={field} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          High estimate (AED)
          <input name="estimateHighAED" inputMode="numeric" pattern="\d{1,9}" required className={field} />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm md:col-span-2">
        Condition report
        <textarea name="conditionReport" required maxLength={4000} rows={4} className={`${field} py-2`} />
      </label>
      <label className="flex flex-col gap-1 text-sm md:col-span-2">
        Documents (optional, for example box, papers, invoice)
        <input name="documents" maxLength={1000} className={field} />
      </label>
      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <button type="submit" disabled={pending} className="min-h-11 rounded-sm bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-60">
          {pending ? 'Adding…' : 'Add lot'}
        </button>
        <p role="status" aria-live="polite" className={state.status === 'error' ? 'text-sm text-warning-foreground' : 'text-sm text-muted-foreground'}>
          {state.message}
        </p>
      </div>
    </form>
  )
}
