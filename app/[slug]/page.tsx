import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageRenderer } from '@/components/page-renderer'
import { cms, type SitePage } from '@/lib/cms'
import { getLocale } from '@/lib/locale'
import { localizePage } from '@/lib/page-translations'
import { RETIRED_PAGE_SLUGS } from '@/lib/retired-pages'

export const revalidate = 60

type Params = Promise<{ slug: string }>
type SearchParams = Promise<Record<string, string | string[] | undefined>>

async function getLivePage(slug: string) {
  if (RETIRED_PAGE_SLUGS.has(slug)) return null
  const page = (await cms.getEntry('pages', slug)) as SitePage | null
  if (!page || page.data.status !== 'published') return null
  return localizePage(page, await getLocale())
}

export async function generateStaticParams() {
  const pages = (await cms.getEntries('pages')) as SitePage[]
  return pages
    .filter((page) => page.data.status === 'published' && !RETIRED_PAGE_SLUGS.has(page.slug))
    .map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const page = await getLivePage((await params).slug)
  if (!page) return {}
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: `/${page.slug}` },
  }
}

export default async function Page({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const page = await getLivePage((await params).slug)
  if (!page) notFound()
  return <PageRenderer page={page} searchParams={await searchParams} />
}
