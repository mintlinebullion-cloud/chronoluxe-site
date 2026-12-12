import type { ListingAuditEntry } from '@/lib/db/schema'

const when = new Intl.DateTimeFormat('en-AE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' })

export function AuditLog({ entries }: { entries: ListingAuditEntry[] }) {
  return (
    <section aria-labelledby="audit-heading" className="flex flex-col gap-4 border border-border bg-card p-5 sm:p-6">
      <h2 id="audit-heading" className="text-lg font-medium text-foreground">Audit log</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">No changes recorded yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <thead className="border-b border-border font-mono text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="py-2 pr-4 font-normal">When (Dubai)</th>
                <th scope="col" className="py-2 pr-4 font-normal">Who</th>
                <th scope="col" className="py-2 pr-4 font-normal">Field</th>
                <th scope="col" className="py-2 pr-4 font-normal">Old</th>
                <th scope="col" className="py-2 font-normal">New</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id} className="border-b border-border align-top last:border-b-0">
                  <td className="py-2 pr-4 whitespace-nowrap text-muted-foreground">{when.format(entry.createdAt)}</td>
                  <td className="py-2 pr-4 text-foreground">{entry.actor}</td>
                  <td className="py-2 pr-4 text-foreground">{entry.field}</td>
                  <td className="max-w-48 py-2 pr-4 font-mono text-xs break-words text-muted-foreground">{entry.oldValue ?? '(blank)'}</td>
                  <td className="max-w-48 py-2 font-mono text-xs break-words text-foreground">{entry.newValue ?? '(blank)'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
