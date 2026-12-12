import type { Readiness } from '@/lib/listing-rules'

export function ReadinessBadge({ readiness, detailed = false }: { readiness: Readiness; detailed?: boolean }) {
  if (readiness.ready) {
    return <span className="inline-flex items-center bg-primary px-2 py-0.5 text-xs font-medium whitespace-nowrap text-primary-foreground">Buy now ready</span>
  }
  return (
    <span className="flex flex-col gap-1">
      <span className="inline-flex w-fit items-center border border-border px-2 py-0.5 text-xs whitespace-nowrap text-foreground">Enquiry only</span>
      <span className={detailed ? 'text-sm leading-relaxed text-muted-foreground' : 'text-xs leading-snug text-muted-foreground'}>
        Missing: {readiness.missing.join(', ')}
      </span>
    </span>
  )
}
