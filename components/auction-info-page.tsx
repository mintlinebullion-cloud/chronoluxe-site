import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { InfoItem, InfoPageCopy } from '@/lib/auction-info'

type Props = { copy: InfoPageCopy; items: InfoItem[]; asQuestions?: boolean }

export function AuctionInfoPage({ copy, items, asQuestions }: Props) {
  const { eyebrow, title, intro, backLabel } = copy
  return (
    <main id="main" className="min-h-[70vh]">
      <section className="bg-primary text-primary-foreground">
        <div className="site-container flex flex-col gap-5 py-12 sm:py-16">
          <Link href="/auctions" className="inline-flex min-h-11 w-fit items-center gap-2 text-sm text-primary-foreground/75 hover:text-primary-foreground">
            <ArrowLeft aria-hidden="true" size={16} className="rtl:rotate-180" /> {backLabel}
          </Link>
          <p className="text-xs uppercase tracking-[0.24em] text-accent">{eyebrow}</p>
          <h1 className="text-balance font-serif text-4xl leading-tight sm:text-5xl">{title}</h1>
          <p className="max-w-2xl text-pretty text-base leading-relaxed text-primary-foreground/75">{intro}</p>
        </div>
      </section>

      <section className="site-container py-12 sm:py-16">
        {asQuestions ? (
          <div className="flex max-w-3xl flex-col border-t border-border">
            {items.map((item) => (
              <details key={item.title} className="border-b border-border">
                <summary className="flex min-h-14 cursor-pointer items-center py-3 font-serif text-xl text-foreground">{item.title}</summary>
                <ItemText item={item} />
              </details>
            ))}
          </div>
        ) : (
          <dl className="grid max-w-4xl gap-x-12 gap-y-8 md:grid-cols-2">
            {items.map((item) => (
              <div key={item.title} className="flex flex-col gap-2 border-t border-border pt-4">
                <dt className="font-serif text-xl text-foreground">{item.title}</dt>
                <dd><ItemText item={item} /></dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    </main>
  )
}

function ItemText({ item }: { item: InfoItem }) {
  return (
    <div className="flex flex-col gap-2 pb-4">
      <p className="text-sm leading-relaxed text-muted-foreground">{item.text}</p>
    </div>
  )
}
