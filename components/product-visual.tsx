import Image from 'next/image'
import { getDisplayPhotos, isPermittedPhoto, type ProductEntry, type ProductPhoto } from '@/lib/cms'

export function photoBadge(photo: ProductPhoto) {
  if (!isPermittedPhoto(photo)) return 'Illustrative image'
  if (!photo.showsActualPiece) return photo.source === 'brand-press' ? 'Brand image · not the actual piece' : 'Reference image · not the actual piece'
  return null
}

export function PhotoBadge({ photo }: { photo: ProductPhoto }) {
  const label = photoBadge(photo)
  if (!label) return null
  return (
    <span className="absolute bottom-3 left-3 bg-primary/85 px-2 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-primary-foreground">
      {label}
    </span>
  )
}

export function ProductVisual({ product, sizes, priority }: { product: ProductEntry; sizes: string; priority?: boolean }) {
  const { brand, model, reference } = product.data
  const [photo] = getDisplayPhotos(product)

  if (photo) {
    return (
      <>
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <PhotoBadge photo={photo} />
      </>
    )
  }

  return (
    <div className="absolute inset-0 flex flex-col justify-between bg-primary p-6 text-primary-foreground">
      <span className="font-mono text-xs uppercase tracking-[0.18em] text-accent">{brand}</span>
      <div>
        <p className="text-balance text-2xl font-medium leading-tight tracking-tight">{model}</p>
        {reference && <p className="mt-2 font-mono text-xs tracking-[0.12em] text-primary-foreground/70">Ref. {reference}</p>}
      </div>
      <span className="text-xs leading-relaxed text-primary-foreground/70">Photographs of the sourced piece are shared before purchase</span>
    </div>
  )
}
