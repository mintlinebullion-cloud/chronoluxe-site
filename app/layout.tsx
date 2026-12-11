import { Geist, Geist_Mono } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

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
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f3f5f3',
  width: 'device-width',
  initialScale: 1,
  userScalable: true,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="bg-background">
      <body className={`${geist.variable} ${geistMono.variable} font-sans antialiased`}>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  )
}
