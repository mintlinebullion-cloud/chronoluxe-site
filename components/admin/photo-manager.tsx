'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowUp, Star, Trash2, Upload } from 'lucide-react'
import { deletePhoto, movePhoto, setMainPhoto, updatePhotoAlt, type PhotoActionResult } from '@/app/admin/listings/actions'
import { sourceLabels } from '@/lib/listing-rules'

export type AdminPhoto = {
  id: number
  source: string
  permissionBy: string | null
  evidence: string | null
  altText: string
  isMain: boolean
  width: number
  height: number
  bytes: number
}

const MAX_ORIGINAL_BYTES = 10 * 1024 * 1024
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_EDGE = 2400

const inputClass = 'min-h-11 w-full border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring'
const iconButton = 'inline-flex min-h-9 items-center gap-1.5 border border-border px-3 text-xs text-foreground hover:border-primary disabled:opacity-40'

/** Resizes in the browser so 10 MB originals fit under the 4.5 MB server request limit. */
async function resizeForWeb(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  for (const quality of [0.9, 0.78, 0.65]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
    if (blob && blob.size <= MAX_UPLOAD_BYTES) return blob
  }
  throw new Error('Could not shrink this photo below 4 MB.')
}

export function PhotoManager({ slug, defaultAlt, photos, contentImageIllustrative }: { slug: string; defaultAlt: string; photos: AdminPhoto[]; contentImageIllustrative: boolean }) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadMessages, setUploadMessages] = useState<string[]>([])
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const files = (data.getAll('files') as File[]).filter((f) => f.size > 0)
    const source = String(data.get('source') ?? '')
    const permissionBy = String(data.get('permissionBy') ?? '').trim()
    const evidence = String(data.get('evidence') ?? '').trim()

    const problems: string[] = []
    if (files.length === 0) problems.push('Choose at least one photo.')
    if (!source) problems.push('Choose the photo source.')
    if (permissionBy.length < 2) problems.push('Enter who gave permission.')
    if (evidence.length < 2) problems.push('Enter a note or evidence reference.')
    if (problems.length) {
      setUploadMessages(problems)
      return
    }

    setUploading(true)
    const results: string[] = []
    let uploaded = 0
    for (const file of files) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        results.push(`${file.name}: only JPG, PNG or WebP.`)
        continue
      }
      if (file.size > MAX_ORIGINAL_BYTES) {
        results.push(`${file.name}: larger than 10 MB.`)
        continue
      }
      try {
        const resized = await resizeForWeb(file)
        const body = new FormData()
        body.set('file', new File([resized], `${file.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp' }))
        body.set('source', source)
        body.set('permissionBy', permissionBy)
        body.set('evidence', evidence)
        const response = await fetch(`/admin/listings/${slug}/photos`, { method: 'POST', body })
        const json = (await response.json().catch(() => ({}))) as { error?: string }
        if (!response.ok) results.push(`${file.name}: ${json.error ?? 'upload failed.'}`)
        else uploaded += 1
      } catch (error) {
        results.push(`${file.name}: ${error instanceof Error ? error.message : 'upload failed.'}`)
      }
    }
    if (uploaded > 0) results.unshift(`Uploaded ${uploaded} ${uploaded === 1 ? 'photo' : 'photos'}.`)
    setUploadMessages(results)
    setUploading(false)
    if (uploaded > 0) {
      formRef.current?.reset()
      router.refresh()
    }
  }

  function run(action: () => Promise<PhotoActionResult>, success?: string) {
    startTransition(async () => {
      const result = await action()
      setActionMessage(result.ok ? (result.message ?? success ?? null) : (result.message ?? 'Something went wrong.'))
      router.refresh()
    })
  }

  return (
    <section aria-labelledby="photos-heading" className="flex flex-col gap-5 border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 id="photos-heading" className="text-lg font-medium text-foreground">Photos</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A photo counts for Buy now only when its source is owner, supplier or brand press and a permission is recorded.
          {contentImageIllustrative && ' The existing content image is an illustrative placeholder and does not count.'}
        </p>
      </div>

      <form ref={formRef} onSubmit={handleUpload} className="flex flex-col gap-4 border border-border bg-muted p-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="files" className="text-sm font-medium text-foreground">Photos (JPG, PNG or WebP, up to 10 MB each)</label>
          <input id="files" name="files" type="file" multiple accept="image/jpeg,image/png,image/webp" className="text-sm text-foreground file:mr-3 file:min-h-10 file:border file:border-border file:bg-card file:px-3 file:text-sm file:text-foreground" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="source" className="text-sm font-medium text-foreground">Source</label>
            <select id="source" name="source" defaultValue="" required className={inputClass}>
              <option value="" disabled>Choose a source</option>
              <option value="owner">Owner</option>
              <option value="supplier">Supplier</option>
              <option value="brand-press">Brand press</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="permissionBy" className="text-sm font-medium text-foreground">Permission given by</label>
            <input id="permissionBy" name="permissionBy" required maxLength={120} autoComplete="off" placeholder="Full name" className={inputClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="evidence" className="text-sm font-medium text-foreground">Note or evidence reference</label>
            <input id="evidence" name="evidence" required maxLength={500} autoComplete="off" placeholder="e.g. WhatsApp 12 Dec, invoice #4471" className={inputClass} />
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">These details apply to every photo in this upload. Alt text defaults to “{defaultAlt}” and can be edited below.</p>
        <button type="submit" disabled={uploading} className="inline-flex min-h-11 w-fit items-center gap-2 bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
          <Upload aria-hidden="true" size={16} /> {uploading ? 'Uploading…' : 'Upload photos'}
        </button>
        {uploadMessages.length > 0 && (
          <ul role="status" className="flex flex-col gap-1 text-sm text-foreground">
            {uploadMessages.map((m) => <li key={m}>{m}</li>)}
          </ul>
        )}
      </form>

      {actionMessage && <p role="status" className="text-sm text-foreground">{actionMessage}</p>}

      {photos.length === 0 ? (
        <p className="text-sm text-muted-foreground">No photos uploaded yet.</p>
      ) : (
        <ol className="flex flex-col gap-4">
          {photos.map((photo, index) => {
            const nonMainIndex = photo.isMain ? -1 : index - (photos[0]?.isMain ? 1 : 0)
            const nonMainCount = photos.filter((p) => !p.isMain).length
            return (
              <li key={photo.id} className="flex flex-col gap-4 border border-border p-4 sm:flex-row">
                {/* eslint-disable-next-line @next/next/no-img-element -- private photos stream from a signed-in admin route */}
                <img src={`/admin/photos/${photo.id}`} alt={photo.altText} width={photo.width} height={photo.height} className="aspect-[4/3] w-full shrink-0 bg-muted object-cover sm:w-48" />
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {photo.isMain && <span className="bg-primary px-2 py-0.5 font-medium text-primary-foreground">Main photo</span>}
                    <span className="border border-border px-2 py-0.5 text-foreground">{sourceLabels[photo.source] ?? photo.source}</span>
                    <span className="text-muted-foreground">#{photo.id} · {photo.width}×{photo.height} · {Math.round(photo.bytes / 1024)} KB</span>
                  </div>
                  <dl className="grid gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-3">
                    <dt className="text-muted-foreground">Permission</dt>
                    <dd className="break-words text-foreground">{photo.permissionBy ?? '-'}</dd>
                    <dt className="text-muted-foreground">Evidence</dt>
                    <dd className="break-words text-foreground">{photo.evidence ?? '-'}</dd>
                  </dl>
                  <form
                    className="flex flex-col gap-2 sm:flex-row sm:items-end"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const alt = String(new FormData(e.currentTarget).get('alt') ?? '')
                      run(() => updatePhotoAlt(photo.id, alt))
                    }}
                  >
                    <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-medium text-foreground">
                      Alt text
                      <input name="alt" defaultValue={photo.altText} maxLength={300} required className={inputClass} />
                    </label>
                    <button type="submit" disabled={isPending} className={`${iconButton} min-h-11`}>Save alt text</button>
                  </form>
                  <div className="flex flex-wrap gap-2">
                    {!photo.isMain && (
                      <button type="button" disabled={isPending} onClick={() => run(() => setMainPhoto(photo.id), 'Main photo updated.')} className={iconButton}>
                        <Star aria-hidden="true" size={14} /> Make main
                      </button>
                    )}
                    {!photo.isMain && (
                      <>
                        <button type="button" disabled={isPending || nonMainIndex <= 0} onClick={() => run(() => movePhoto(photo.id, 'up'))} className={iconButton} aria-label={`Move photo ${photo.id} up`}>
                          <ArrowUp aria-hidden="true" size={14} /> Up
                        </button>
                        <button type="button" disabled={isPending || nonMainIndex >= nonMainCount - 1} onClick={() => run(() => movePhoto(photo.id, 'down'))} className={iconButton} aria-label={`Move photo ${photo.id} down`}>
                          <ArrowDown aria-hidden="true" size={14} /> Down
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        if (window.confirm('Delete this photo permanently? This cannot be undone.')) run(() => deletePhoto(photo.id), 'Photo deleted.')
                      }}
                      className={iconButton}
                    >
                      <Trash2 aria-hidden="true" size={14} /> Delete
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
