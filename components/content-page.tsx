import { Content } from 'v0-cms/react'
import type { SitePage } from '@/lib/cms'

export function ContentPage({ page, children }: { page: SitePage; children?: React.ReactNode }) {
  return (
    <main className="site-container min-h-[70vh] py-12 sm:py-16 lg:py-20">
      <article className="mx-auto max-w-3xl">
        {page.data.eyebrow && <p className="font-mono text-xs uppercase tracking-[0.17em] text-muted-foreground">{page.data.eyebrow}</p>}
        <h1 className="mt-3 text-balance text-4xl font-medium tracking-[-0.04em] text-foreground sm:text-5xl">{page.title}</h1>
        {page.description && <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">{page.description}</p>}
        <div className="cms-prose mt-10 border-t border-border pt-8">
          <Content markdown={page.body} />
        </div>
        {children}
      </article>
    </main>
  )
}
