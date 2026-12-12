import Link from 'next/link'
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { company, whatsappHref } from '@/lib/company'

const rowLink =
  'inline-flex min-h-11 items-center gap-2 text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink'

export function ContactDetails() {
  return (
    <div className="flex flex-col gap-8">
      <a
        href={whatsappHref('Hello Chrono Luxe, I have a question.')}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-sm bg-accent px-6 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-ink sm:w-fit"
      >
        <MessageCircle aria-hidden="true" size={18} /> Message us on WhatsApp
        <span className="sr-only">(opens in a new tab)</span>
      </a>

      <dl className="flex flex-col divide-y divide-border border-y border-border text-sm">
        <div className="flex flex-col gap-1 py-4">
          <dt className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Telephone</dt>
          <dd><a href={company.phoneHref} className={rowLink}><Phone aria-hidden="true" size={16} /> {company.phoneDisplay}</a></dd>
        </div>
        <div className="flex flex-col gap-1 py-4">
          <dt className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Email</dt>
          <dd><a href={`mailto:${company.email}`} className={`${rowLink} break-all`}><Mail aria-hidden="true" size={16} className="shrink-0" /> {company.email}</a></dd>
        </div>
        <div className="flex flex-col gap-1 py-4">
          <dt className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Address</dt>
          <dd className="flex flex-col gap-1">
            <span className="inline-flex items-center gap-2 text-foreground"><MapPin aria-hidden="true" size={16} /> {company.address}</span>
            <a href={company.mapHref} target="_blank" rel="noopener noreferrer" className={`${rowLink} text-muted-foreground`}>
              Open in Google Maps <ArrowUpRight aria-hidden="true" size={14} />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </dd>
        </div>
        <div className="flex flex-col gap-1 py-4">
          <dt className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Registered company</dt>
          <dd className="flex flex-col gap-1">
            <span className="text-foreground">{company.legalName}</span>
            {company.licenceNumber && <span className="text-muted-foreground">Licence no. {company.licenceNumber}</span>}
            <Link href="/company" className={`${rowLink} text-muted-foreground`}>Company details</Link>
          </dd>
        </div>
      </dl>
    </div>
  )
}
