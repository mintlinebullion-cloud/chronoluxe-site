import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { asc, desc } from 'drizzle-orm'
import { LotImportForm } from '@/components/admin/lot-import-form'
import { isAdminRequest } from '@/lib/admin-guard'
import { db } from '@/lib/db'
import { importedLotsAdmin, lotImportAudit } from '@/lib/db/schema'
import { formatDubaiTime } from '@/lib/format'

export const metadata: Metadata = {
  title: 'Import lots | Admin',
  robots: { index: false, follow: false },
}

async function loadState() {
  try {
    const [lots, history] = await Promise.all([
      db
        .select({ lotNo: importedLotsAdmin.lotNo, slug: importedLotsAdmin.slug, brand: importedLotsAdmin.brand, model: importedLotsAdmin.model })
        .from(importedLotsAdmin)
        .orderBy(asc(importedLotsAdmin.lotNo)),
      db
        .select({
          id: lotImportAudit.id,
          actor: lotImportAudit.actor,
          action: lotImportAudit.action,
          fileName: lotImportAudit.fileName,
          rowCount: lotImportAudit.rowCount,
          inserted: lotImportAudit.inserted,
          updated: lotImportAudit.updated,
          createdAt: lotImportAudit.createdAt,
        })
        .from(lotImportAudit)
        .orderBy(desc(lotImportAudit.createdAt))
        .limit(20),
    ])
    return { ready: true as const, lots, history }
  } catch (error) {
    if ((error as { code?: string })?.code === '42P01') return { ready: false as const, lots: [], history: [] }
    throw error
  }
}

export default async function AdminImportPage() {
  await connection()
  if (!(await isAdminRequest())) notFound()
  const { ready, lots, history } = await loadState()

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-5 py-10">
      <header className="flex flex-col gap-2 border-b border-border pb-6">
        <nav aria-label="Admin" className="flex gap-4 font-mono text-xs uppercase tracking-widest text-muted-foreground">
          <Link href="/admin/listings" className="hover:text-foreground">Listings</Link>
          <Link href="/admin/auctions" className="hover:text-foreground">Auctions</Link>
          <span className="text-foreground">Import</span>
        </nav>
        <h1 className="text-2xl font-medium text-foreground">Import lots from your spreadsheet</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Serial numbers, reserves, deposits, year, papers details, photo file names and notes are saved in private columns. The public site never reads them. A lot appears publicly only once you upload at least one owner photo for it.
        </p>
      </header>

      {!ready ? (
        <p role="status" className="rounded-sm border border-border p-4 text-sm text-foreground">
          The import tables do not exist yet. Review and run <span className="font-mono">scripts/006-imported-lots.sql</span>, then reload this page.
        </p>
      ) : (
        <LotImportForm />
      )}

      <section aria-labelledby="current-heading" className="flex flex-col gap-3">
        <h2 id="current-heading" className="text-lg font-medium text-foreground">Imported lots ({lots.length})</h2>
        {lots.length > 0 ? (
          <ul className="flex flex-col divide-y divide-border rounded-sm border border-border bg-card text-sm">
            {lots.map((lot) => (
              <li key={lot.lotNo} className="flex flex-wrap justify-between gap-2 px-4 py-3">
                <span>Lot {lot.lotNo} · {lot.brand} {lot.model}</span>
                <span className="font-mono text-xs text-muted-foreground">{lot.slug}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No lots imported yet. The public site shows zero lots.</p>
        )}
      </section>

      <section aria-labelledby="audit-heading" className="flex flex-col gap-3">
        <h2 id="audit-heading" className="text-lg font-medium text-foreground">Import log</h2>
        {history.length > 0 ? (
          <ul className="flex flex-col divide-y divide-border rounded-sm border border-border bg-card text-sm">
            {history.map((entry) => (
              <li key={entry.id} className="flex flex-wrap justify-between gap-2 px-4 py-3">
                <span>
                  {entry.action} · {entry.fileName ?? 'file'} · {entry.rowCount} rows
                  {entry.action === 'committed' ? ` · ${entry.inserted} new, ${entry.updated} updated` : ''}
                </span>
                <span className="text-muted-foreground">{entry.actor} · {formatDubaiTime(entry.createdAt.toISOString())}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No imports yet.</p>
        )}
      </section>
    </main>
  )
}
