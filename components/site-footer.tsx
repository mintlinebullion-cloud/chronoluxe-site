import Link from 'next/link'
import { BrandLogo } from '@/components/brand-logo'

const policyLinks = [
  { href: '/shipping', label: 'Shipping & delivery' },
  { href: '/returns', label: 'Returns' },
  { href: '/refund-policy', label: 'Refunds' },
  { href: '/cancellation', label: 'Cancellations' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms & conditions' },
  { href: '/authenticity', label: 'Authenticity' },
  { href: '/faq', label: 'FAQs' },
]

export function SiteFooter() {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="site-container grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.1fr] lg:py-16">
        <div>
          <Link href="/" aria-label="Chrono Luxe home" className="inline-flex">
            <BrandLogo tone="inverse" />
          </Link>
          <p className="mt-7 max-w-xs text-sm leading-relaxed text-primary-foreground/75">A Dubai-based house for timepieces, handbags, accessories and auction enquiries.</p>
        </div>
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-accent">Company</h2>
          <p className="mt-4 text-sm leading-relaxed text-primary-foreground/75">Chrono Lux for Auctions Organizing, Sole Establishment. Licence no. 1582747, commercial registration no. 1374967.</p>
          <p className="mt-2 text-sm leading-relaxed text-primary-foreground/75">Al Mateena, Dubai, United Arab Emirates</p>
          <a className="mt-4 block text-sm underline-offset-4 hover:underline" href="tel:+971559688837">+971 55 968 8837</a>
          <a className="mt-2 block break-all text-sm underline-offset-4 hover:underline" href="mailto:chrono.luxedxb@gmail.com">chrono.luxedxb@gmail.com</a>
        </div>
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-accent">Customer information</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 text-sm text-primary-foreground/75">
            {policyLinks.map((link) => (
              <li key={link.href}><Link href={link.href} className="underline-offset-4 hover:text-primary-foreground hover:underline">{link.label}</Link></li>
            ))}
            <li><Link href="/company" className="underline-offset-4 hover:text-primary-foreground hover:underline">Company details</Link></li>
            <li><Link href="/contact" className="underline-offset-4 hover:text-primary-foreground hover:underline">Contact</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/15">
        <div className="site-container flex flex-col gap-2 py-5 text-xs text-primary-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} CHRONO LUXE. All rights reserved.</span>
          <span>Product and order terms must be confirmed in writing before purchase.</span>
        </div>
      </div>
    </footer>
  )
}
