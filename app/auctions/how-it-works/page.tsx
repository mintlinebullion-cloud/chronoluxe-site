import type { Metadata } from 'next'
import { AuctionInfoPage } from '@/components/auction-info-page'
import { howAuctionsWork } from '@/lib/auction-info'

export const metadata: Metadata = {
  title: 'How our auctions work',
  description: 'Registration, verification, fees, payment, collection and extension rules for Chrono Luxe online auctions in Dubai.',
  alternates: { canonical: '/auctions/how-it-works' },
}

export default function HowAuctionsWorkPage() {
  return (
    <AuctionInfoPage
      eyebrow="Online auctions"
      title="How our auctions work"
      intro="Every term below is confirmed in writing before an auction. Items marked to be confirmed have not been set yet, so no figure is shown."
      items={howAuctionsWork}
    />
  )
}
