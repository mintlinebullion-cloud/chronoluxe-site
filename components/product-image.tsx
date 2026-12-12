import Image from 'next/image'
import { BrandMark } from '@/components/brand-mark'
import { cn } from '@/lib/utils'

type Photo = { src: string; alt: string } | null | undefined

export function ProductImage({
  photo,
  brand,
  model,
  reference,
  sizes,
  priority,
  className,
}: {
  photo: Photo
  brand: string
  model?: string
  reference?: string
  sizes: string
  priority?: boolean
  className?: string
}) {
  if (!photo?.src) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-muted px-4 text-center">
        <BrandMark className="size-9 opacity-60" />
        <div className="flex flex-col gap-1">
          <span className="text-balance font-serif text-xl leading-tight text-foreground/80 sm:text-2xl">{brand}</span>
          {model && <span className="line-clamp-2 text-pretty text-xs leading-relaxed text-muted-foreground sm:text-sm">{model}</span>}
          {reference && !model?.includes(reference) && <span className="text-xs text-muted-foreground">Ref. {reference}</span>}
        </div>
        <span className="mt-1 border-t border-border pt-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Photographs on request</span>
      </div>
    )
  }
  return <Image src={photo.src} alt={photo.alt} fill priority={priority} sizes={sizes} className={cn('object-cover', className)} />
}
