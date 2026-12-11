import { notFound } from 'next/navigation'
import { HomePage } from '@/components/home-page'
import { cms, type SitePage } from '@/lib/cms'

export default async function Page() {
  const pages = (await cms.getEntries('pages')) as SitePage[]
  const published = pages.filter((page) => page.data.status === 'published')
  const home = published.find((page) => page.slug === 'home')
  if (!home) notFound()

  const categories = published.filter((page) => page.data.pageType === 'category')
  return <HomePage page={home} categories={categories} />
}
