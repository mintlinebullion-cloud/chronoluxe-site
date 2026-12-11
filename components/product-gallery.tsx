import Image from 'next/image'
import { PhotoBadge, ProductVisual } from '@/components/product-visual'
import { getDisplayPhotos, isPermittedPhoto, photoSourceLabels, type ProductEntry, type ProductPhoto } from '@/lib/cms'

function photoCredit(photo: ProductPhoto) {
  if (!isPermittedPhoto(photo)) return 'Illustrative image, not a photograph of the actual piece. Photographs of the sourced piece are shared before purchase.'
  const scope = photo.showsActualPiece ? 'Shows the actual piece.' : 'Not the actual piece.'
  return `${photoSourceLabels[photo.source]}: ${photo.credit}. ${scope}`
}

export function ProductGallery({ product }: { product: ProductEntry }) {
  const [primary, ...rest] = getDisplayPhotos(product)

  return (
    <div className="flex flex-col gap-3">
      <figure className="flex flex-col gap-2">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          <ProductVisual product={product} priority sizes="(max-width: 1024px) 100vw, 50vw" />
        </div>
        {primary && <figcaption className="text-xs leading-relaxed text-muted-foreground">{photoCredit(primary)}</figcaption>}
      </figure>
      {rest.length > 0 && (
        <ul className="grid grid-cols-3 gap-3" aria-label="More photos">
          {rest.map((photo) => (
            <li key={photo.src}>
              <figure className="flex flex-col gap-1">
                <div className="relative aspect-square overflow-hidden bg-muted">
                  <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 1024px) 33vw, 16vw" className="object-cover" />
                  <PhotoBadge photo={photo} />
                </div>
                <figcaption className="text-[11px] leading-snug text-muted-foreground">{photoCredit(photo)}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
