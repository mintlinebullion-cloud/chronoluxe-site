import type { Metadata } from 'next'
import { AuctionInfoPage } from '@/components/auction-info-page'
import { auctionFaq } from '@/lib/auction-info'

export const metadata: Metadata = {
  title: 'Auction FAQ',
  description: 'Answers about Chrono Luxe online auctions: dates, start times, registration, fees, payment and deposits.',
  alternates: { canonical: '/auctions/faq' },
}

export default function AuctionFaqPage() {
  return (
    <AuctionInfoPage
      eyebrow="Online auctions"
      title="Auction FAQ"
      intro="Short answers to common questions."
      items={auctionFaq}
      asQuestions
    />
  )
}
