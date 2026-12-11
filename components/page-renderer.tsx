import { CollectionPage } from '@/components/collection-page'
import { ContentPage } from '@/components/content-page'
import { cms, type ProductEntry, type SitePage } from '@/lib/cms'

export async function PageRenderer({ page }: { page: SitePage }) {
  if (page.data.pageType !== 'category' || !page.data.category) {
    return <ContentPage page={page} />
  }

  const entries = (await cms.getEntries('products')) as ProductEntry[]
  const products = entries.filter((product) => product.data.status === 'published' && product.data.category === page.data.category)

  return <CollectionPage page={page} products={products} />
}
