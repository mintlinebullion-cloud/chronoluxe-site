import Link from 'next/link'
import { BrandLockup } from '@/components/brand-mark'
import { company } from '@/lib/company'
import { getDictionary, type Locale } from '@/lib/i18n'

const shopHrefs = ['/watches', '/handbags', '/accessories', '/auctions'] as const
const policyHrefs = ['/shipping', '/returns', '/refund-policy', '/cancellation', '/authenticity', '/faq', '/privacy', '/terms'] as const

function LinkList({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xs uppercase tracking-[0.2em] text-accent">{title}</h2>
      <ul className="flex flex-col gap-3 text-sm text-primary-foreground/75">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="transition-colors hover:text-primary-foreground">{link.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getDictionary(locale)
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="site-container grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1fr] lg:py-20">
        <div className="flex flex-col gap-4">
          <Link href="/" aria-label={t.home} className="w-fit">
            <BrandLockup tone="dark" />
          </Link>
          <p className="max-w-xs text-sm leading-relaxed text-primary-foreground/70">{t.footer.tagline}</p>
        </div>
        <LinkList title={t.footer.shop} links={shopHrefs.map((href) => ({ href, label: t.nav[href] }))} />
        <div className="flex flex-col gap-4">
          <LinkList title={t.footer.care} links={policyHrefs.map((href) => ({ href, label: t.footer.policies[href] }))} />
          {t.footer.englishOnly && <p className="max-w-xs text-xs leading-relaxed text-primary-foreground/60">{t.footer.englishOnly}</p>}
        </div>
        <div className="flex flex-col gap-4">
          <h2 className="text-xs uppercase tracking-[0.2em] text-accent">{t.footer.contact}</h2>
          <div className="flex flex-col gap-3 text-sm text-primary-foreground/75">
            <p>{company.address}</p>
            <a className="transition-colors hover:text-primary-foreground" href={company.phoneHref} dir="ltr">{company.phoneDisplay}</a>
            <a className="break-all transition-colors hover:text-primary-foreground" href={`mailto:${company.email}`} dir="ltr">{company.email}</a>
            <Link href="/company" className="transition-colors hover:text-primary-foreground">{t.footer.company}</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-primary-foreground/15">
        <div className="site-container flex flex-col gap-2 py-5 text-xs text-primary-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {t.footer.rights}</span>
          <span>{t.footer.payments}</span>
        </div>
      </div>
    </footer>
  )
}
