import Link from 'next/link'
import { ProductImage } from '@/components/product-image'
import type { ProductEntry } from '@/lib/cms'
import type { PublicPhoto } from '@/lib/listings'
import type { Availability } from '@/lib/orders'

export function formatAED(value: number) {
  return new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 }).format(value)
}

const statusLabel: Record<Availability, string> = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
}

export function ProductCard({
  product,
  photo,
  availability,
  priority,
  enquiryOnly,
}: {
  product: ProductEntry
  photo?: PublicPhoto
  availability?: Availability
  priority?: boolean
  enquiryOnly?: boolean
}) {
  const status: Availability = product.data.inventoryStatus === 'available' ? availability ?? 'available' : product.data.inventoryStatus
  return (
    <Link href={`/product/${product.slug}`} className="group flex flex-col gap-4 focus-visible:outline-none">
      <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-muted ring-offset-4 ring-offset-background group-focus-visible:ring-2 group-focus-visible:ring-accent">
        <ProductImage
          photo={photo}
          brand={product.data.brand}
          model={product.data.model}
          reference={product.data.reference}
          sizes="(max-width: 1024px) 50vw, 33vw"
          priority={priority}
          className="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium ${
            status === 'sold' ? 'bg-primary text-primary-foreground' : 'bg-background/90 text-foreground'
          }`}
        >
          {status === 'available' && <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />}
          {statusLabel[status]}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{product.data.brand}</p>
        <h3 className="text-pretty font-serif text-xl leading-snug text-foreground">{product.data.model}</h3>
        <div className="mt-1 flex items-center justify-between gap-3 text-sm">
          {enquiryOnly ? (
            <span className="font-medium text-accent-ink">Enquiry only</span>
          ) : (
            <span className="font-medium text-foreground">{formatAED(product.data.priceAED)}</span>
          )}
          <span className="text-muted-foreground">{product.data.condition}</span>
        </div>
      </div>
    </Link>
  )
}
