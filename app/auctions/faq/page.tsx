import type { Metadata } from 'next'
import { AuctionInfoPage } from '@/components/auction-info-page'
import { auctionFaq } from '@/lib/auction-info'

export const metadata: Metadata = {
  title: 'Auction FAQ',
  description: 'Answers about Chrono Luxe online auctions: dates, start times, registration, deposits, fees and extension rules.',
  alternates: { canonical: '/auctions/faq' },
}

export default function AuctionFaqPage() {
  return (
    <AuctionInfoPage
      eyebrow="Online auctions"
      title="Auction FAQ"
      intro="Short answers to common questions. Anything marked to be confirmed will be set before bidding is offered."
      items={auctionFaq}
      asQuestions
    />
  )
}
