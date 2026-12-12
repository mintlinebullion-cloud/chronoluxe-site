import type { Metadata } from 'next'
import { AuctionInfoPage } from '@/components/auction-info-page'
import { getHowAuctionsWork } from '@/lib/auction-info'
import { getLocale } from '@/lib/locale'

export async function generateMetadata(): Promise<Metadata> {
  const { copy } = getHowAuctionsWork(await getLocale())
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: '/auctions/how-it-works' },
  }
}

export default async function HowAuctionsWorkPage() {
  const { copy, items } = getHowAuctionsWork(await getLocale())
  return <AuctionInfoPage copy={copy} items={items} />
}
