import Image from 'next/image'
import type { ProductEntry } from '@/lib/cms'

export function ProductVisual({ product, sizes, priority }: { product: ProductEntry; sizes: string; priority?: boolean }) {
  const { image, imageIsIllustrative, brand, model, reference } = product.data

  if (image) {
    return (
      <>
        <Image
          src={image}
          alt={imageIsIllustrative ? `Illustrative image in the style of the ${brand} ${model}` : `${brand} ${model}`}
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {imageIsIllustrative && (
          <span className="absolute bottom-3 left-3 bg-primary/85 px-2 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-primary-foreground">
            Illustrative image
          </span>
        )}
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
