import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageRenderer } from '@/components/page-renderer'
import { cms, type SitePage } from '@/lib/cms'

export async function generateStaticParams() {
  const pages = (await cms.getEntries('pages')) as SitePage[]
  return pages.filter((page) => page.data.status === 'published').map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const page = (await cms.getEntry('pages', slug)) as SitePage | null
  if (!page || page.data.status !== 'published') return {}
  return {
    title: page.title,
    description: page.description,
  }
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = (await cms.getEntry('pages', slug)) as SitePage | null
  if (!page || page.data.status !== 'published') notFound()
  return <PageRenderer page={page} />
}
