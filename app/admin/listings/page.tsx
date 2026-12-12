import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { ListingsTable } from '@/components/admin/listings-table'
import { isAdminRequest } from '@/lib/admin-guard'
import { getAdminListingRows } from '@/lib/listings'

export const metadata: Metadata = {
  title: 'Listings | Admin',
  robots: { index: false, follow: false },
}

export default async function AdminListingsPage() {
  await connection()
  if (!(await isAdminRequest())) notFound()
  const rows = await getAdminListingRows()

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 py-10">
      <header className="flex flex-col gap-2 border-b border-border pb-6">
        <nav aria-label="Admin" className="flex gap-4 font-mono text-xs uppercase tracking-widest text-muted-foreground">
          <span className="text-foreground">Listings</span>
          <Link href="/admin/orders" className="hover:text-foreground">Orders</Link>
        </nav>
        <h1 className="text-2xl font-medium text-foreground">Listings</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Enter price, status, condition and photos for each piece. Buy now appears on the public page only when Publish is on, the price is above 0, the status is “available”, the condition is set, and at least one photo has a source and a recorded permission.
        </p>
      </header>
      <ListingsTable rows={rows} />
    </main>
  )
}
