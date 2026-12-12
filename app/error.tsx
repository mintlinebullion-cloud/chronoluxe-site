'use client'

import Link from 'next/link'
import { useEffect } from 'react'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="site-container flex min-h-[60vh] flex-col justify-center gap-6 py-20">
      <p className="text-xs uppercase tracking-[0.2em] text-accent-ink">Something went wrong</p>
      <h1 className="max-w-2xl text-balance font-serif text-4xl leading-tight text-foreground sm:text-6xl">We could not load this page.</h1>
      <p className="max-w-xl leading-relaxed text-muted-foreground">
        Please try again. If it keeps happening, contact the team and we will help directly.
        {error.digest && <span className="mt-2 block text-xs">Reference: {error.digest}</span>}
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="inline-flex min-h-12 items-center rounded-sm bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Try again
        </button>
        <Link href="/contact" className="inline-flex min-h-12 items-center rounded-sm border border-border px-6 text-sm text-foreground hover:border-primary">
          Contact Chrono Luxe
        </Link>
      </div>
    </main>
  )
}
