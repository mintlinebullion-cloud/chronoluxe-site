'use client'

import { useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { bulkPublishListings, type BulkPublishResult } from '@/app/admin/listings/actions'
import { ReadinessBadge } from '@/components/admin/readiness-badge'
import type { AdminListingRow } from '@/lib/listings'

const statusLabels: Record<string, string> = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
  'on-request': 'On request',
}

const aed = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 2 })

const controlClass = 'min-h-10 border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring'

export function ListingsTable({ rows }: { rows: AdminListingRow[] }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [readiness, setReadiness] = useState<'all' | 'ready' | 'enquiry'>('all')
  const [missingPhoto, setMissingPhoto] = useState(false)
  const [missingPrice, setMissingPrice] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [result, setResult] = useState<BulkPublishResult | null>(null)
  const [pending, startTransition] = useTransition()

  const categories = useMemo(() => [...new Set(rows.map((r) => r.category))].sort(), [rows])

  const filtered = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
    return rows.filter((row) => {
      if (category !== 'all' && row.category !== category) return false
      if (readiness === 'ready' && !row.readiness.ready) return false
      if (readiness === 'enquiry' && row.readiness.ready) return false
      if (missingPhoto && row.permittedPhotoCount > 0) return false
      if (missingPrice && row.priceAED !== null && row.priceAED > 0) return false
      const haystack = `${row.brand} ${row.model} ${row.slug}`.toLowerCase()
      return terms.every((term) => haystack.includes(term))
    })
  }, [rows, query, category, readiness, missingPhoto, missingPrice])

  const readyCount = rows.filter((r) => r.readiness.ready).length
  const publishReadySlugs = useMemo(() => new Set(rows.filter((r) => r.publishReady).map((r) => r.slug)), [rows])
  const visibleReady = filtered.filter((r) => r.publishReady).map((r) => r.slug)
  const selectedReady = [...selected].filter((slug) => publishReadySlugs.has(slug))
  const allVisibleSelected = visibleReady.length > 0 && visibleReady.every((slug) => selected.has(slug))

  function toggle(slug: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(slug)
      else next.delete(slug)
      return next
    })
  }

  function toggleAllVisible(checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const slug of visibleReady) {
        if (checked) next.add(slug)
        else next.delete(slug)
      }
      return next
    })
  }

  function publish(slugs: string[]) {
    if (slugs.length === 0) return
    setResult(null)
    startTransition(async () => {
      const res = await bulkPublishListings(slugs)
      setResult(res)
      if (res.ok) setSelected(new Set())
    })
  }

  return (
    <section aria-labelledby="listings-heading" className="flex flex-col gap-4">
      <h2 id="listings-heading" className="sr-only">All listings</h2>
      <div className="flex flex-col gap-3 border border-border bg-card p-4 lg:flex-row lg:flex-wrap lg:items-end">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted-foreground">
          Search brand or model
          <span className="relative flex items-center">
            <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 text-muted-foreground" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. Rolex Daytona" className={`${controlClass} w-full pl-9`} />
          </span>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${controlClass} capitalize`}>
            <option value="all">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Readiness
          <select value={readiness} onChange={(e) => setReadiness(e.target.value as typeof readiness)} className={controlClass}>
            <option value="all">All</option>
            <option value="ready">Buy now ready</option>
            <option value="enquiry">Enquiry only</option>
          </select>
        </label>
        <div className="flex flex-wrap gap-4 text-sm text-foreground lg:pb-2">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={missingPhoto} onChange={(e) => setMissingPhoto(e.target.checked)} className="size-4 accent-primary" />
            Missing permitted photo
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={missingPrice} onChange={(e) => setMissingPrice(e.target.checked)} className="size-4 accent-primary" />
            Missing price
          </label>
        </div>
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing {filtered.length} of {rows.length} listings · {readyCount} Buy now ready · {publishReadySlugs.size} ready to publish
      </p>

      <div className="flex flex-col gap-3 border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Bulk publish turns Publish on for pieces that already meet every other Buy now requirement. Pieces that are not ready are skipped.
        </p>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => publish(selectedReady)}
            disabled={pending || selectedReady.length === 0}
            className="min-h-10 border border-border px-4 text-sm text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            Publish selected ({selectedReady.length})
          </button>
          <button
            type="button"
            onClick={() => publish([...publishReadySlugs])}
            disabled={pending || publishReadySlugs.size === 0}
            className="min-h-10 bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? 'Publishing…' : `Publish all ready (${publishReadySlugs.size})`}
          </button>
        </div>
      </div>
      <p role="status" aria-live="polite" className={result ? (result.ok ? 'text-sm text-foreground' : 'text-sm text-destructive') : 'sr-only'}>
        {result?.message}
      </p>

      <div className="overflow-x-auto border border-border bg-card">
        <table className="w-full min-w-[60rem] border-collapse text-left text-sm">
          <thead className="border-b border-border font-mono text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th scope="col" className="w-10 px-4 py-3 font-normal">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  disabled={visibleReady.length === 0}
                  onChange={(e) => toggleAllVisible(e.target.checked)}
                  aria-label="Select all visible pieces ready to publish"
                  className="size-4 accent-primary disabled:opacity-40"
                />
              </th>
              <th scope="col" className="px-4 py-3 font-normal">Brand</th>
              <th scope="col" className="px-4 py-3 font-normal">Model</th>
              <th scope="col" className="px-4 py-3 font-normal">Category</th>
              <th scope="col" className="px-4 py-3 text-right font-normal">Price AED</th>
              <th scope="col" className="px-4 py-3 font-normal">Status</th>
              <th scope="col" className="px-4 py-3 font-normal">Condition</th>
              <th scope="col" className="px-4 py-3 font-normal">Photos</th>
              <th scope="col" className="px-4 py-3 font-normal">Buy now</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.slug} className="border-b border-border align-top last:border-b-0 hover:bg-muted">
                <td className="px-4 py-3">
                  {row.publishReady && (
                    <input
                      type="checkbox"
                      checked={selected.has(row.slug)}
                      onChange={(e) => toggle(row.slug, e.target.checked)}
                      aria-label={`Select ${row.brand} ${row.model} for publishing`}
                      className="size-4 accent-primary"
                    />
                  )}
                </td>
                <td className="px-4 py-3 text-foreground">{row.brand}</td>
                <td className="px-4 py-3">
                  <Link href={`/admin/listings/${row.slug}`} className="font-medium text-foreground underline-offset-4 hover:underline">{row.model}</Link>
                  {row.ownerPublish && <span className="ml-2 font-mono text-[11px] uppercase tracking-wider text-accent">Published</span>}
                </td>
                <td className="px-4 py-3 capitalize text-muted-foreground">{row.category}</td>
                <td className="px-4 py-3 text-right font-mono text-foreground">{row.priceAED === null ? <span className="text-muted-foreground">-</span> : aed.format(row.priceAED)}</td>
                <td className="px-4 py-3 text-foreground">
                  {statusLabels[row.inventoryStatus] ?? row.inventoryStatus}
                  {row.statusFromContent && <span className="block text-xs text-muted-foreground">from content</span>}
                </td>
                <td className="px-4 py-3 capitalize text-foreground">{row.condition ?? <span className="text-muted-foreground">-</span>}</td>
                <td className="px-4 py-3 text-foreground">
                  {row.photoCount}
                  <span className="block text-xs text-muted-foreground">{row.permittedPhotoCount} permitted{row.illustrativeCount > 0 && ` · ${row.illustrativeCount} illustrative`}</span>
                </td>
                <td className="max-w-56 px-4 py-3"><ReadinessBadge readiness={row.readiness} /></td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">No listings match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
