import type { MetadataRoute } from 'next'
import { cms, type ProductEntry, type SitePage } from '@/lib/cms'
import { getPublicListings } from '@/lib/listings'
import { getPublicImportedLots } from '@/lib/public-lots'
import { siteUrl } from '@/lib/site-url'
import { RETIRED_PAGE_SLUGS } from '@/lib/retired-pages'

export const dynamic = 'force-dynamic'

const staticRoutes = ['/', '/auctions', '/auctions/how-it-works', '/auctions/faq', '/contact']
const SITEMAP_EXCLUDED_SLUGS = new Set(['promotion-terms'])

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  const entries: MetadataRoute.Sitemap = staticRoutes.map((path) => ({
    url: `${siteUrl}${path === '/' ? '' : path}`,
    lastModified: now,
    changeFrequency: path === '/' ? 'daily' : 'weekly',
    priority: path === '/' ? 1 : 0.7,
  }))

  try {
    const pages = (await cms.getEntries('pages')) as SitePage[]
    for (const page of pages) {
      if (page.data.status !== 'published' || page.data.pageType === 'home') continue
      if (staticRoutes.includes(`/${page.slug}`)) continue
      if (RETIRED_PAGE_SLUGS.has(page.slug) || SITEMAP_EXCLUDED_SLUGS.has(page.slug)) continue
      entries.push({
        url: `${siteUrl}/${page.slug}`,
        lastModified: now,
        changeFrequency: page.data.pageType === 'category' ? 'daily' : 'monthly',
        priority: page.data.pageType === 'category' ? 0.9 : 0.4,
      })
    }

    const products = (await cms.getEntries('products')) as ProductEntry[]
    const listings = await getPublicListings(products)
    for (const listing of listings) {
      entries.push({
        url: `${siteUrl}/product/${listing.product.slug}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.8,
      })
    }
  } catch (error) {
    console.error('Sitemap content lookup failed', error)
  }

  for (const lot of await getPublicImportedLots()) {
    entries.push({ url: `${siteUrl}/lots/${lot.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 })
  }

  return entries
}
