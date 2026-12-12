'use client'

import { useActionState } from 'react'
import { saveListing, type SaveState } from '@/app/admin/listings/actions'
import type { OwnerValues } from '@/lib/listings'

type ContentValues = {
  priceAED: number | null
  inventoryStatus: string
  condition: string | null
  reference: string | null
  authenticityDetails: string | null
}

const fieldLabels: Record<string, string> = {
  priceAED: 'Price (AED)',
  inventoryStatus: 'Status',
  condition: 'Condition',
  authenticityDetails: 'Authenticity details',
  reference: 'Reference',
  ownerPublish: 'Publish',
}

const inputClass =
  'min-h-11 w-full border border-border bg-card px-3 text-sm text-foreground aria-invalid:border-foreground aria-invalid:outline-1 aria-invalid:outline-foreground focus-visible:outline-2 focus-visible:outline-ring'

function Hint({ id, children }: { id: string; children: React.ReactNode }) {
  return <p id={id} className="text-xs leading-relaxed text-muted-foreground">{children}</p>
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return <p id={id} className="text-xs font-medium leading-relaxed text-foreground">{message}</p>
}

export function ListingForm({ slug, version, values, content }: { slug: string; version: number; values: OwnerValues; content: ContentValues }) {
  const [state, formAction, pending] = useActionState<SaveState, FormData>(saveListing, { status: 'idle' })
  const submitted = state.status === 'error' ? state.values : undefined
  const errors = state.errors ?? {}

  const initial = {
    priceAED: submitted?.priceAED ?? (values.priceAED === null ? '' : String(values.priceAED)),
    inventoryStatus: submitted?.inventoryStatus ?? values.inventoryStatus ?? '',
    condition: submitted?.condition ?? values.condition ?? '',
    authenticityDetails: submitted?.authenticityDetails ?? values.authenticityDetails ?? '',
    reference: submitted?.reference ?? values.reference ?? '',
    ownerPublish: submitted?.ownerPublish ?? values.ownerPublish,
  }

  return (
    <section aria-labelledby="details-heading" className="flex flex-col gap-5 border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 id="details-heading" className="text-lg font-medium text-foreground">Details</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">Blank fields stay blank. Nothing is filled in for you.</p>
      </div>

      <form action={formAction} key={`${version}-${state.status}`} className="flex flex-col gap-5" noValidate>
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="version" value={version} />

        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="priceAED" className="text-sm font-medium text-foreground">Price in AED</label>
            <input
              id="priceAED"
              name="priceAED"
              inputMode="decimal"
              autoComplete="off"
              defaultValue={initial.priceAED}
              placeholder="e.g. 45000"
              aria-invalid={Boolean(errors.priceAED)}
              aria-describedby="priceAED-hint priceAED-error"
              className={`${inputClass} font-mono`}
            />
            <Hint id="priceAED-hint">Digits only. Leave blank for “Price on request”.</Hint>
            <FieldError id="priceAED-error" message={errors.priceAED} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="inventoryStatus" className="text-sm font-medium text-foreground">Status</label>
            <select id="inventoryStatus" name="inventoryStatus" defaultValue={initial.inventoryStatus} aria-invalid={Boolean(errors.inventoryStatus)} aria-describedby="status-hint status-error" className={inputClass}>
              <option value="">Not set</option>
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="sold">Sold</option>
            </select>
            <Hint id="status-hint">If not set, the content value applies: {content.inventoryStatus}.</Hint>
            <FieldError id="status-error" message={errors.inventoryStatus} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="condition" className="text-sm font-medium text-foreground">Condition</label>
            <select id="condition" name="condition" defaultValue={initial.condition} aria-invalid={Boolean(errors.condition)} aria-describedby="condition-error" className={inputClass}>
              <option value="">Not set</option>
              <option value="new">New</option>
              <option value="pre-owned">Pre-owned</option>
              <option value="vintage">Vintage</option>
            </select>
            <FieldError id="condition-error" message={errors.condition} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reference" className="text-sm font-medium text-foreground">Reference number</label>
            <input id="reference" name="reference" autoComplete="off" defaultValue={initial.reference} maxLength={80} aria-invalid={Boolean(errors.reference)} aria-describedby="reference-hint reference-error" className={`${inputClass} font-mono`} />
            <Hint id="reference-hint">{content.reference ? `If blank, the content reference applies: ${content.reference}.` : 'No reference in content.'}</Hint>
            <FieldError id="reference-error" message={errors.reference} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="authenticityDetails" className="text-sm font-medium text-foreground">Authenticity details <span className="font-normal text-muted-foreground">(optional)</span></label>
          <textarea
            id="authenticityDetails"
            name="authenticityDetails"
            rows={3}
            maxLength={2000}
            defaultValue={initial.authenticityDetails}
            placeholder="e.g. Full set: box and papers dated 2023. Serial inspected in person."
            aria-invalid={Boolean(errors.authenticityDetails)}
            aria-describedby="authenticity-error"
            className={`${inputClass} py-2 leading-relaxed`}
          />
          <FieldError id="authenticity-error" message={errors.authenticityDetails} />
        </div>

        <label className="flex items-start gap-3 border-t border-border pt-5">
          <input type="checkbox" name="ownerPublish" defaultChecked={initial.ownerPublish} className="mt-0.5 size-5 shrink-0 accent-primary" aria-describedby="publish-hint" />
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium text-foreground">Publish my details and photos on the public page</span>
            <span id="publish-hint" className="text-xs leading-relaxed text-muted-foreground">Off until you turn it on. While off, the public page shows the original content and stays enquiry-only.</span>
          </span>
        </label>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center justify-center bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
            {pending ? 'Saving…' : 'Save details'}
          </button>
          {state.message && (
            <p role={state.status === 'error' ? 'alert' : 'status'} className="text-sm text-foreground">{state.message}</p>
          )}
        </div>
      </form>

      {state.status === 'saved' && state.changes && (
        <div className="border border-border bg-muted p-4" role="status">
          <p className="text-sm font-medium text-foreground">What changed</p>
          <ul className="mt-2 flex flex-col gap-1 text-sm text-foreground">
            {state.changes.map((change) => (
              <li key={change.field}>
                <span className="text-muted-foreground">{fieldLabels[change.field]}:</span>{' '}
                <span className="font-mono">{change.oldValue ?? '(blank)'}</span> → <span className="font-mono">{change.newValue ?? '(blank)'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
