import { authenticityAnswers } from '@/lib/trust'

const questions = [
  { key: 'inspectedBy', title: 'Who inspects each piece' },
  { key: 'documents', title: 'Documents that come with a piece' },
  { key: 'warranty', title: 'Warranty' },
] as const

/** Renders nothing until Chrono Luxe fills in its own answers in lib/trust.ts. */
export function AuthenticityAnswers() {
  const answered = questions.filter(({ key }) => authenticityAnswers[key]?.trim())
  if (answered.length === 0) return null

  return (
    <section aria-labelledby="our-process-title" className="mt-12 border-t border-border pt-8">
      <h2 id="our-process-title" className="font-serif text-2xl text-foreground">Our process</h2>
      <dl className="mt-6 flex flex-col divide-y divide-border border-y border-border">
        {answered.map(({ key, title }) => (
          <div key={key} className="flex flex-col gap-2 py-5">
            <dt className="text-sm font-medium text-foreground">{title}</dt>
            <dd className="text-sm leading-relaxed text-muted-foreground">{authenticityAnswers[key]}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
