import type { Metadata } from 'next'
import { Amiri } from 'next/font/google'
import { contrastPairs, contrastRatio, palette, passes } from '@/lib/brand/contrast'

const amiri = Amiri({ subsets: ['arabic'], weight: ['400', '700'], variable: '--font-arabic' })

export const metadata: Metadata = {
  title: 'Brand directions',
  description: 'Internal preview of Chrono Luxe logo directions and visual system.',
  robots: { index: false, follow: false },
}

const directions = [
  {
    id: 'a',
    name: 'Direction A',
    summary: 'Refined CL monogram in a thin double ring, with a serif wordmark.',
    wordmark: <span className="font-serif text-3xl tracking-[0.14em] uppercase">Chrono Luxe</span>,
    arabic: <span className="text-3xl">كرونو لوكس</span>,
  },
  {
    id: 'b',
    name: 'Direction B',
    summary: 'Wordmark only, widely spaced capitals, a small gold diamond as the detail.',
    wordmark: (
      <span className="flex items-center gap-3 font-serif text-2xl uppercase tracking-[0.42em]">
        Chrono
        <span aria-hidden className="size-2 rotate-45 bg-[var(--brand-gold)]" />
        Luxe
      </span>
    ),
    arabic: (
      <span className="flex items-center gap-3 text-3xl">
        كرونو <span aria-hidden className="size-2 rotate-45 bg-[var(--brand-gold)]" /> لوكس
      </span>
    ),
  },
  {
    id: 'c',
    name: 'Direction C',
    summary: 'Emblem from a watch crown and dial with a gold 12 o’clock index. Built for 16 px.',
    wordmark: <span className="text-xl font-medium uppercase tracking-[0.28em]">Chrono Luxe</span>,
    arabic: <span className="text-3xl font-bold">كرونو لوكس</span>,
  },
] as const

const iconSizes = [16, 32, 180, 512] as const

function Direction({ d }: { d: (typeof directions)[number] }) {
  const base = `/brand/${d.id}`
  return (
    <article className="flex flex-col gap-6 border border-border bg-card p-6">
      <header className="flex flex-col gap-1">
        <h2 className="font-serif text-3xl">{d.name}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{d.summary}</p>
      </header>

      <section aria-label="Full colour" className="flex flex-col gap-2">
        <h3 className="text-xs uppercase tracking-[0.2em] text-accent">Full colour</h3>
        <div className="flex items-center gap-4 border border-border bg-background p-6 text-foreground">
          {d.id !== 'b' && <img src={`${base}/mark-full.svg`} alt="" width={56} height={56} />}
          <div className="flex flex-col gap-1">
            {d.wordmark}
            <span className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Dubai · United Arab Emirates</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4">
        <section aria-label="One colour" className="flex flex-col gap-2">
          <h3 className="text-xs uppercase tracking-[0.2em] text-accent">One colour</h3>
          <div className="flex h-28 items-center justify-center border border-border bg-background">
            <img src={`${base}/mark-mono.svg`} alt="" width={64} height={64} />
          </div>
        </section>
        <section aria-label="White on dark" className="flex flex-col gap-2">
          <h3 className="text-xs uppercase tracking-[0.2em] text-accent">White on dark</h3>
          <div className="flex h-28 items-center justify-center bg-[var(--brand-teal)]">
            <img src={`${base}/mark-reverse.svg`} alt="" width={64} height={64} />
          </div>
        </section>
      </div>

      <section aria-label="Arabic wordmark" className="flex flex-col gap-2">
        <h3 className="text-xs uppercase tracking-[0.2em] text-accent">Arabic wordmark (for your review)</h3>
        <div dir="rtl" lang="ar" className={`${amiri.className} flex items-center justify-center gap-4 bg-[var(--brand-teal)] p-6 text-[var(--brand-on-dark)]`}>
          {d.arabic}
        </div>
      </section>

      <section aria-label="Favicon and app icon" className="flex flex-col gap-2">
        <h3 className="text-xs uppercase tracking-[0.2em] text-accent">Favicon and app icon, actual size</h3>
        <div className="flex flex-wrap items-end gap-4 border border-border bg-background p-4">
          {iconSizes.slice(0, 3).map((size) => (
            <img key={size} src={`${base}/icon-${size}.png`} alt={`${size} pixel icon`} width={size > 64 ? 90 : size} height={size > 64 ? 90 : size} />
          ))}
        </div>
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {iconSizes.map((size) => (
            <a key={size} className="underline underline-offset-2" href={`${base}/icon-${size}.png`}>{size} PNG</a>
          ))}
          <a className="underline underline-offset-2" href={`${base}/icon.svg`}>SVG</a>
        </p>
      </section>

      <section aria-label="Social avatar" className="flex items-center gap-4">
        <img src={`${base}/avatar-400.png`} alt="Social avatar" width={72} height={72} className="rounded-full" />
        <p className="text-xs text-muted-foreground">Social avatar, 400 × 400, safe inside a circle crop.</p>
      </section>
    </article>
  )
}

export default function BrandPage() {
  const style = {
    '--brand-teal': palette.teal,
    '--brand-gold': palette.gold,
    '--brand-on-dark': palette.onDark,
  } as React.CSSProperties

  return (
    <main id="main" style={style} className="site-container flex flex-col gap-16 py-14">
      <header className="flex max-w-2xl flex-col gap-3">
        <p className="text-xs uppercase tracking-[0.2em] text-accent">Internal preview, not indexed</p>
        <h1 className="font-serif text-5xl text-balance">Three logo directions</h1>
        <p className="leading-relaxed text-muted-foreground">
          Nothing on the site uses these yet. Choose A, B or C and I will apply it to the header, footer, favicon, manifest and emails.
          Wordmarks here are set in the site fonts; the chosen one will be converted to outlines.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        {directions.map((d) => <Direction key={d.id} d={d} />)}
      </div>

      <section className="grid gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-3">
          <h2 className="font-serif text-3xl">Clear space</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Keep empty space on every side equal to the height of the letter C in the wordmark (for marks: one quarter of the mark’s width). No text, edges or photo detail inside it.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="font-serif text-3xl">Minimum size</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Mark: 16 px on screen using the small icon file, 24 px for the ringed mark. Wordmark: 96 px wide on screen, 25 mm in print. Below these sizes use the mark alone.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="font-serif text-3xl">Do not</h2>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Stretch, rotate, outline or add shadows.</li>
            <li>Recolour outside teal, gold, ivory and white.</li>
            <li>Put gold on the light surface for small text (it fails contrast; use gold ink).</li>
            <li>Place on busy photo areas without the dark panel.</li>
            <li>Combine with competitor or watch-brand logos.</li>
          </ul>
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="font-serif text-3xl">Colour tokens and WCAG AA check</h2>
          <p className="text-sm text-muted-foreground">Calculated on this page from the token values. Text needs 4.5:1, borders and focus rings 3:1.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-[0.15em] text-muted-foreground">
              <tr><th className="py-3 font-normal">Pair</th><th className="font-normal">Sample</th><th className="font-normal">Ratio</th><th className="font-normal">Result</th></tr>
            </thead>
            <tbody>
              {contrastPairs.map((pair) => {
                const ok = passes(pair)
                return (
                  <tr key={pair.label} className="border-b border-border">
                    <td className="py-3">{pair.label}</td>
                    <td><span className="inline-block px-3 py-1" style={{ color: pair.fg, background: pair.bg }}>Aa Chrono</span></td>
                    <td className="tabular-nums">{contrastRatio(pair.fg, pair.bg).toFixed(2)}:1</td>
                    <td>{ok ? 'Pass' : pair.label.includes('decoration') ? 'Fail: decoration only' : 'Fail'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-serif text-3xl">Photography direction</h2>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Our own pieces only, on dark velvet with a soft rim light, plus macro shots of the dial, caseback and clasp. No stock photos, no brand or retailer images, and every photo recorded with its source and permission.
        </p>
      </section>
    </main>
  )
}
