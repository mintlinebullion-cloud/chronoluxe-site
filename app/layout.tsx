import { Geist, IBM_Plex_Sans_Arabic, Instrument_Serif } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getDictionary } from '@/lib/i18n'
import { getLocale } from '@/lib/locale'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const instrumentSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--font-instrument-serif' })
const plexArabic = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600'], variable: '--font-plex-arabic', display: 'swap' })

export const metadata: Metadata = {
  title: {
    default: 'Chrono Luxe Dubai | Watches, Handbags & Auctions',
    template: '%s | Chrono Luxe Dubai',
  },
  description: 'Explore Chrono Luxe, a Dubai-based house for watches, handbags, accessories and auction enquiries. Contact the team for current availability and written terms.',
  metadataBase: new URL('https://chronoluxe.ae'),
  openGraph: {
    title: 'Chrono Luxe Dubai',
    description: 'Watches, handbags, accessories and auction enquiries from Dubai.',
    type: 'website',
    locale: 'en_AE',
  },
  icons: {
    icon: [
      { url: '/brand/a/icon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/brand/a/icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/a/icon-small.svg', type: 'image/svg+xml' },
    ],
    apple: '/brand/a/icon-180.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f4f4f2',
  width: 'device-width',
  initialScale: 1,
  userScalable: true,
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale()
  const t = getDictionary(locale)
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className="bg-background">
      <body className={`${geist.variable} ${instrumentSerif.variable} ${plexArabic.variable} font-sans antialiased`}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-3 focus:text-sm focus:text-primary-foreground"
        >
          {t.skip}
        </a>
        <SiteHeader locale={locale} />
        <div id="main-content" tabIndex={-1} className="outline-none">
          {children}
        </div>
        <SiteFooter locale={locale} />
      </body>
    </html>
  )
}
