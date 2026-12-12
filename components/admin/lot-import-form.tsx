'use client'

import { useActionState } from 'react'
import { commitImport, previewImport, type ImportState } from '@/app/admin/import/actions'
import { LOT_COLUMNS, MAX_LOTS } from '@/lib/lot-import'

const initial: ImportState = { status: 'idle' }
const aed = (value: number | null) => (value === null ? 'Hidden' : `AED ${value.toLocaleString('en-AE')}`)

function IssueList({ title, issues }: { title: string; issues: { row: number; field?: string; message: string }[] }) {
  if (issues.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
        {issues.map((issue, index) => (
          <li key={index}>
            {issue.row > 0 ? `Row ${issue.row}` : 'File'}
            {issue.field ? ` · ${issue.field}` : ''}: {issue.message}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function LotImportForm() {
  const [preview, previewAction, previewing] = useActionState(previewImport, initial)
  const [saved, commitAction, saving] = useActionState(commitImport, initial)
  const state = saved.status !== 'idle' ? saved : preview

  return (
    <div className="flex flex-col gap-6">
      <form action={previewAction} className="flex flex-col gap-3 rounded-sm border border-border bg-card p-5">
        <label htmlFor="lot-csv" className="text-sm font-medium text-foreground">Spreadsheet exported as CSV</label>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {'Columns, in any order: '}
          <span className="font-mono text-xs">{LOT_COLUMNS.join(', ')}</span>
          {`. Up to ${MAX_LOTS} lots in one file. No photo links: upload owner photos separately in admin. Nothing is saved until you confirm the preview.`}
        </p>
        <input id="lot-csv" name="file" type="file" accept=".csv,text/csv" required className="text-sm text-foreground" />
        <button type="submit" disabled={previewing} className="min-h-11 w-fit rounded-sm bg-primary px-5 text-sm text-primary-foreground disabled:opacity-60">
          {previewing ? 'Checking...' : 'Preview import'}
        </button>
      </form>

      <div aria-live="polite" className="flex flex-col gap-4">
        {state.status === 'error' && (
          <div role="alert" className="flex flex-col gap-3 rounded-sm border border-destructive p-4">
            <p className="text-sm font-medium text-destructive">{state.message}</p>
            {state.errors && <IssueList title="Problems" issues={state.errors} />}
          </div>
        )}

        {state.status === 'committed' && (
          <p className="rounded-sm border border-border p-4 text-sm text-foreground">
            Saved: {state.inserted} new, {state.updated} updated. Lots appear publicly only after you upload an owner photo for each one.
          </p>
        )}

        {preview.status === 'preview' && saved.status !== 'committed' && (
          <section aria-labelledby="preview-heading" className="flex flex-col gap-4">
            <h2 id="preview-heading" className="text-lg font-medium text-foreground">
              Preview of {preview.fileName} ({preview.rows.length} lots)
            </h2>
            <div className="overflow-x-auto rounded-sm border border-border">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Lots to import</caption>
                <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2">Lot</th>
                    <th scope="col" className="px-3 py-2">Piece</th>
                    <th scope="col" className="px-3 py-2">Condition and public note</th>
                    <th scope="col" className="px-3 py-2">Box and papers</th>
                    <th scope="col" className="px-3 py-2">Opening bid (public)</th>
                    <th scope="col" className="px-3 py-2">Private: serial, reserve, deposit, year</th>
                    <th scope="col" className="px-3 py-2">Change</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {preview.rows.map((row) => (
                    <tr key={row.lotNo}>
                      <td className="px-3 py-2">{row.lotNo}</td>
                      <td className="px-3 py-2">
                        {row.brand} {row.model}
                        {row.reference ? ` · ${row.reference}` : ''}
                        <span className="block font-mono text-xs text-muted-foreground">/lots/{row.slug}</span>
                      </td>
                      <td className="px-3 py-2">
                        {row.condition}
                        {row.publicNotes ? <span className="block text-xs text-muted-foreground">{row.publicNotes}</span> : null}
                      </td>
                      <td className="px-3 py-2">{row.boxAndPapers ? 'Yes' : 'No'}</td>
                      <td className="px-3 py-2">{aed(row.startingBidAED)}</td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {row.serialLast4 ? `...${row.serialLast4}` : 'no serial'} · {aed(row.reserveAED)} · {aed(row.depositAED)} · {row.year ?? 'no year'}
                      </td>
                      <td className="px-3 py-2">{preview.existingLots.includes(row.lotNo) ? 'Update' : 'New'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <IssueList title="Notes" issues={preview.warnings} />
            <form action={commitAction} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="csv" value={preview.csv} />
              <input type="hidden" name="hash" value={preview.hash} />
              <input type="hidden" name="fileName" value={preview.fileName} />
              <button type="submit" disabled={saving} className="min-h-11 rounded-sm bg-primary px-5 text-sm text-primary-foreground disabled:opacity-60">
                {saving ? 'Saving...' : `Confirm and save ${preview.rows.length} lots`}
              </button>
              <span className="text-xs text-muted-foreground">The file is checked again on the server before saving.</span>
            </form>
          </section>
        )}
      </div>
    </div>
  )
}
