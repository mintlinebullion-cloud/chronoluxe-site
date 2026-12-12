import type { Metadata } from 'next'
import { AuctionInfoPage } from '@/components/auction-info-page'
import { howAuctionsWork } from '@/lib/auction-info'

export const metadata: Metadata = {
  title: 'How our auctions work',
  description: 'Registration, bidding, fees, payment, deposits and delivery for Chrono Luxe online auctions in Dubai.',
  alternates: { canonical: '/auctions/how-it-works' },
}

export default function HowAuctionsWorkPage() {
  return (
    <AuctionInfoPage
      eyebrow="Online auctions"
      title="How our auctions work"
      intro="The terms for each auction are confirmed in writing before it starts."
      items={howAuctionsWork}
    />
  )
}
