import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { BrandLogo } from '@/components/brand-logo'

const links = [
  { href: '/watches', label: 'Watches' },
  { href: '/handbags', label: 'Handbags' },
  { href: '/accessories', label: 'Accessories' },
  { href: '/auctions', label: 'Auctions' },
  { href: '/about', label: 'Our house' },
]

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-background">
      <div className="site-container flex min-h-20 items-center justify-between gap-6 py-4">
        <Link href="/" className="shrink-0" aria-label="Chrono Luxe home">
          <BrandLogo />
        </Link>
        <Link href="/contact" className="hidden items-center gap-2 text-sm text-foreground transition-colors hover:text-muted-foreground sm:inline-flex">
          Speak with our team
          <ArrowUpRight aria-hidden="true" size={15} />
        </Link>
      </div>
      <nav aria-label="Main navigation" className="border-t border-border">
        <div className="site-container flex flex-wrap gap-x-4 gap-y-2 py-3 text-xs text-muted-foreground sm:flex-nowrap sm:gap-7 sm:text-sm">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="shrink-0 transition-colors hover:text-foreground">
              {link.label}
            </Link>
          ))}
          <Link href="/contact" className="shrink-0 text-foreground sm:hidden">Contact</Link>
        </div>
      </nav>
    </header>
  )
}
