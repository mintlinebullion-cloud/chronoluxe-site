import { Check, Minus } from 'lucide-react'
import { INCLUSION_FIELDS, hasAnyInclusion, type Inclusions } from '@/lib/inclusion-fields'

/** Shows only the items the owner has set for this listing in /admin. */
export function WhatYouReceive({ inclusions }: { inclusions: Inclusions }) {
  if (!hasAnyInclusion(inclusions)) return null
  const rows = INCLUSION_FIELDS.filter(({ key }) => inclusions[key] !== null)

  return (
    <section aria-labelledby="receive-title" className="border-t border-border py-5">
      <h2 id="receive-title" className="text-sm font-medium text-foreground">What you receive</h2>
      <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        {rows.map(({ key, label }) => {
          const included = inclusions[key] === true
          return (
            <li key={key} className="flex items-center gap-2">
              {included ? (
                <Check aria-hidden="true" size={16} className="text-accent-ink" />
              ) : (
                <Minus aria-hidden="true" size={16} className="text-muted-foreground" />
              )}
              <span className={included ? 'text-foreground' : 'text-muted-foreground'}>{label}</span>
              <span className="sr-only">{included ? ': included' : ': not included'}</span>
              {!included && <span aria-hidden="true" className="text-xs text-muted-foreground">(not included)</span>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
