'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BrandLockup } from '@/components/brand-mark'
import { LanguageSwitch } from '@/components/language-switch'
import { getDictionary, type Locale } from '@/lib/i18n'

const mainHrefs = ['/watches', '/handbags', '/accessories', '/auctions', '/about'] as const

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

function SearchForm({ id, label, placeholder, onSubmit }: { id: string; label: string; placeholder: string; onSubmit?: () => void }) {
  return (
    <form action="/search" method="get" role="search" onSubmit={onSubmit} className="relative flex items-center">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search aria-hidden="true" size={16} className="pointer-events-none absolute start-3 text-muted-foreground" />
      <input
        id={id}
        name="q"
        type="search"
        maxLength={80}
        placeholder={placeholder}
        className="min-h-11 w-full rounded-sm border border-border bg-card pe-3 ps-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary"
      />
    </form>
  )
}

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = getDictionary(locale)
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const links = mainHrefs.map((href) => ({ href, label: t.nav[href] }))

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="site-container flex h-16 items-center justify-between gap-4">
        <Link href="/" onClick={() => setOpen(false)} aria-label={t.home} className="flex min-h-11 items-center">
          <BrandLockup />
        </Link>

        <nav aria-label={t.mainNav} className="hidden lg:block">
          <ul className="flex items-center gap-7 text-sm">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActive(pathname, link.href) ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-11 items-center border-b transition-colors hover:text-foreground',
                    isActive(pathname, link.href) ? 'border-accent text-foreground' : 'border-transparent text-muted-foreground',
                  )}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden w-56 xl:block">
            <SearchForm id="header-search" label={t.searchLabel} placeholder={t.searchPlaceholder} />
          </div>
          <LanguageSwitch locale={locale} label={t.switchLabel} text={t.switchTo} className="hidden sm:inline-flex" />
          <Link
            href="/search"
            aria-label={t.search}
            className="inline-flex size-11 items-center justify-center rounded-sm text-foreground xl:hidden"
          >
            <Search aria-hidden="true" size={20} />
          </Link>
          <Link
            href="/contact"
            aria-current={isActive(pathname, '/contact') ? 'page' : undefined}
            className="inline-flex min-h-11 items-center rounded-sm bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t.contact}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.closeMenu : t.openMenu}
            className="inline-flex size-11 items-center justify-center rounded-sm text-foreground lg:hidden"
          >
            {open ? <X aria-hidden="true" size={20} /> : <Menu aria-hidden="true" size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label={t.mobileNav} className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-border bg-background lg:hidden">
          <div className="site-container flex flex-col gap-2 py-4">
            <SearchForm id="mobile-search" label={t.searchLabel} placeholder={t.searchPlaceholder} onSubmit={() => setOpen(false)} />
            <ul className="flex flex-col">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(pathname, link.href) ? 'page' : undefined}
                    className={cn(
                      'flex min-h-12 items-center border-b border-border font-serif text-xl',
                      isActive(pathname, link.href) ? 'text-accent-ink' : 'text-foreground',
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <LanguageSwitch locale={locale} label={t.switchLabel} text={t.switchTo} className="self-start px-0 sm:hidden" />
          </div>
        </nav>
      )}
    </header>
  )
}
