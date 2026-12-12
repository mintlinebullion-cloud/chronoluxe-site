'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react'
import { ProductImage } from '@/components/product-image'
import type { PublicPhoto } from '@/lib/listings'
import { cn } from '@/lib/utils'

export function ProductGallery({ photos, brand }: { photos: PublicPhoto[]; brand: string }) {
  const [active, setActive] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const [origin, setOrigin] = useState('50% 50%')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const current = photos[active]

  function openViewer() {
    setZoomed(false)
    dialogRef.current?.showModal()
  }

  function handleMove(event: React.MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    setOrigin(`${((event.clientX - rect.left) / rect.width) * 100}% ${((event.clientY - rect.top) / rect.height) * 100}%`)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-muted">
        <ProductImage photo={current} brand={brand} priority sizes="(max-width: 1024px) 100vw, 55vw" />
        {current && (
          <button
            type="button"
            onClick={openViewer}
            className="absolute bottom-3 right-3 inline-flex min-h-11 items-center gap-2 rounded-sm bg-background/90 px-3 text-sm text-foreground backdrop-blur hover:bg-background"
          >
            <Maximize2 aria-hidden="true" size={16} /> Zoom
          </button>
        )}
      </div>

      {photos.length > 1 && (
        <ul className="grid grid-cols-5 gap-2" aria-label="Product photos">
          {photos.map((photo, index) => (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show photo ${index + 1} of ${photos.length}`}
                aria-pressed={index === active}
                className={cn(
                  'relative block aspect-square w-full overflow-hidden rounded-sm bg-muted transition-opacity',
                  index === active ? 'ring-1 ring-foreground' : 'opacity-60 hover:opacity-100',
                )}
              >
                <Image src={photo.src} alt="" fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {current && (
        <dialog
          ref={dialogRef}
          aria-label={`Enlarged photo: ${current.alt}`}
          onClick={(event) => event.target === dialogRef.current && dialogRef.current.close()}
          className="m-auto h-dvh max-h-none w-dvw max-w-none bg-primary p-0 text-primary-foreground backdrop:bg-primary/80"
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 p-3">
              <p className="text-sm">
                Photo {active + 1} of {photos.length}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setZoomed((value) => !value)}
                  aria-pressed={zoomed}
                  className="inline-flex size-11 items-center justify-center rounded-sm hover:bg-primary-foreground/10"
                >
                  {zoomed ? <ZoomOut aria-hidden="true" size={20} /> : <ZoomIn aria-hidden="true" size={20} />}
                  <span className="sr-only">{zoomed ? 'Zoom out' : 'Zoom in'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  className="inline-flex size-11 items-center justify-center rounded-sm hover:bg-primary-foreground/10"
                >
                  <X aria-hidden="true" size={20} />
                  <span className="sr-only">Close</span>
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setZoomed((value) => !value)}
              onMouseMove={handleMove}
              aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
              className={cn('relative flex-1 overflow-hidden', zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in')}
            >
              <Image
                src={current.src}
                alt={current.alt}
                fill
                sizes="100vw"
                style={{ transformOrigin: origin }}
                className={cn('object-contain transition-transform duration-200 motion-reduce:transition-none', zoomed && 'scale-[2.5]')}
              />
            </button>
          </div>
        </dialog>
      )}
    </div>
  )
}
