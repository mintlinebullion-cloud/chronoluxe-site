import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

export default function NotFound() {
  return (
    <main className="site-container flex min-h-[60vh] flex-col justify-center gap-6 py-20">
      <p className="text-xs uppercase tracking-[0.2em] text-accent-ink">Page not found</p>
      <h1 className="max-w-2xl text-balance font-serif text-4xl leading-tight text-foreground sm:text-6xl">This page is no longer on display.</h1>
      <p className="max-w-xl leading-relaxed text-muted-foreground">
        The piece may have been sold or the link may have changed. Search the collection or ask the team about it.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/search" className="inline-flex min-h-12 items-center gap-2 rounded-sm bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Search the collection <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <Link href="/contact" className="inline-flex min-h-12 items-center rounded-sm border border-border px-6 text-sm text-foreground hover:border-primary">
          Contact Chrono Luxe
        </Link>
      </div>
    </main>
  )
}
