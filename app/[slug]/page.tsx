import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageRenderer } from '@/components/page-renderer'
import { cms, type SitePage } from '@/lib/cms'

export const revalidate = 60

type Params = Promise<{ slug: string }>
type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function generateStaticParams() {
  const pages = (await cms.getEntries('pages')) as SitePage[]
  return pages.filter((page) => page.data.status === 'published').map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params
  const page = (await cms.getEntry('pages', slug)) as SitePage | null
  if (!page || page.data.status !== 'published') return {}
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: `/${page.slug}` },
  }
}

export default async function Page({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { slug } = await params
  const page = (await cms.getEntry('pages', slug)) as SitePage | null
  if (!page || page.data.status !== 'published') notFound()
  return <PageRenderer page={page} searchParams={await searchParams} />
}
