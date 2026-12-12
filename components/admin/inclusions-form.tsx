'use client'

import { useActionState } from 'react'
import { saveInclusions, type InclusionsState } from '@/app/admin/listings/inclusions-actions'
import { INCLUSION_FIELDS, type Inclusions } from '@/lib/inclusion-fields'

const toChoice = (value: boolean | null) => (value === null ? '' : value ? 'yes' : 'no')

export function InclusionsForm({ slug, values }: { slug: string; values: Inclusions }) {
  const [state, action, pending] = useActionState<InclusionsState, FormData>(saveInclusions, {})

  return (
    <section aria-labelledby="inclusions-title" className="flex flex-col gap-4 border border-border bg-card p-5">
      <div className="flex flex-col gap-1">
        <h2 id="inclusions-title" className="text-lg font-medium text-foreground">What you receive</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Shown on the product page only for items you set. Leave an item as Not set to keep it off the page.
        </p>
      </div>
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="slug" value={slug} />
        <div className="grid gap-4 sm:grid-cols-2">
          {INCLUSION_FIELDS.map(({ key, label }) => (
            <div key={key} className="flex flex-col gap-2">
              <label htmlFor={`inclusion-${key}`} className="text-sm font-medium text-foreground">{label}</label>
              <select
                id={`inclusion-${key}`}
                name={key}
                defaultValue={toChoice(values[key])}
                className="min-h-11 rounded-sm border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
              >
                <option value="">Not set</option>
                <option value="yes">Included</option>
                <option value="no">Not included</option>
              </select>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-11 items-center rounded-sm bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {pending ? 'Saving' : 'Save what you receive'}
          </button>
          <p role="status" aria-live="polite" className="text-sm">
            {state.error ? <span className="text-destructive">{state.error}</span> : state.ok ? <span className="text-muted-foreground">Saved.</span> : null}
          </p>
        </div>
      </form>
    </section>
  )
}
