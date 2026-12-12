import type { Metadata } from 'next'
import { AuctionInfoPage } from '@/components/auction-info-page'
import { getAuctionFaq } from '@/lib/auction-info'
import { getLocale } from '@/lib/locale'

export async function generateMetadata(): Promise<Metadata> {
  const { copy } = getAuctionFaq(await getLocale())
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: '/auctions/faq' },
  }
}

export default async function AuctionFaqPage() {
  const { copy, items } = getAuctionFaq(await getLocale())
  return <AuctionInfoPage copy={copy} items={items} asQuestions />
}
