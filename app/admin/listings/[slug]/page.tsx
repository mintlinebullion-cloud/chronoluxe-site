import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { AuditLog } from '@/components/admin/audit-log'
import { InclusionsForm } from '@/components/admin/inclusions-form'
import { getInclusions } from '@/lib/inclusions'
import { ListingForm } from '@/components/admin/listing-form'
import { PhotoManager } from '@/components/admin/photo-manager'
import { ReadinessBadge } from '@/components/admin/readiness-badge'
import { isAdminRequest } from '@/lib/admin-guard'
import { inventoryLabels } from '@/lib/cms'
import { defaultAltText, getAdminListing } from '@/lib/listings'

export const metadata: Metadata = {
  title: 'Edit listing | Admin',
  robots: { index: false, follow: false },
}

export default async function AdminListingPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection()
  if (!(await isAdminRequest())) notFound()
  const { slug } = await params
  const listing = await getAdminListing(slug)
  if (!listing) notFound()
  const { product, values, version, photos, readiness, audit } = listing
  const inclusions = await getInclusions(product.slug)

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-5 py-10">
      <header className="flex flex-col gap-3 border-b border-border pb-6">
        <Link href="/admin/listings" className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft aria-hidden="true" size={15} /> All listings
        </Link>
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{product.data.brand} · {product.data.category}</p>
        <h1 className="text-balance text-2xl font-medium text-foreground">{product.title}</h1>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <ReadinessBadge readiness={readiness} detailed />
          <Link href={`/product/${product.slug}`} target="_blank" className="inline-flex w-fit items-center gap-2 text-sm text-foreground underline-offset-4 hover:underline">
            View public page <ExternalLink aria-hidden="true" size={14} />
          </Link>
        </div>
      </header>

      <ListingForm
        slug={product.slug}
        version={version}
        values={values}
        content={{
          priceAED: product.data.priceAED ?? null,
          inventoryStatus: inventoryLabels[product.data.inventoryStatus],
          condition: product.data.condition ?? null,
          reference: product.data.reference ?? null,
          authenticityDetails: product.data.authenticityDetails ?? null,
        }}
      />

      <InclusionsForm slug={product.slug} values={inclusions} />

      <PhotoManager
        slug={product.slug}
        defaultAlt={defaultAltText(product, values.reference)}
        contentImageIllustrative={Boolean(product.data.image)}
        photos={photos.map((p) => ({
          id: p.id,
          source: p.source,
          permissionBy: p.permissionBy,
          evidence: p.evidence,
          altText: p.altText,
          isMain: p.isMain,
          width: p.width,
          height: p.height,
          bytes: p.bytes,
        }))}
      />

      <AuditLog entries={audit} />
    </main>
  )
}
