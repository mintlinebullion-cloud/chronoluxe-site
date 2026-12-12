'use client'

import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react'
import {
  CONSIGN_CONDITIONS,
  MAX_ENQUIRY_PHOTOS,
  consignConditionLabels,
  validateEnquiry,
  type EnquiryFieldErrors,
  type EnquiryFieldName,
} from '@/lib/enquiry-validation'

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

type Props = {
  kind: 'contact' | 'consign'
  listing?: { slug: string; title: string } | null
  auction?: { isoDate: string; label: string } | null
  fallbackEmail: string
}

const inputClass =
  'min-h-11 w-full rounded-sm border border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink aria-[invalid=true]:border-destructive sm:text-sm'

async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('resize failed'))), 'image/jpeg', 0.82))
}

function Field({
  id,
  label,
  hint,
  error,
  optional,
  children,
}: {
  id: EnquiryFieldName
  label: string
  hint?: string
  error?: string
  optional?: boolean
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label} {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
      {children}
      {error && <p id={`${id}-error`} className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

export function EnquiryForm({ kind, listing, auction, fallbackEmail }: Props) {
  const formRef = useRef<HTMLFormElement>(null)
  const turnstileRef = useRef<TurnstileInstance>(null)
  const [errors, setErrors] = useState<EnquiryFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')

  const describedBy = (id: EnquiryFieldName, hasHint = false) =>
    [hasHint ? `${id}-hint` : null, errors[id] ? `${id}-error` : null].filter(Boolean).join(' ') || undefined

  function focusFirstError(fieldErrors: EnquiryFieldErrors) {
    const first = Object.keys(fieldErrors)[0]
    if (first) formRef.current?.querySelector<HTMLElement>(`#${first}`)?.focus()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return
    const form = event.currentTarget
    const data = new FormData(form)
    const fields: Record<string, string> = {}
    data.forEach((value, key) => {
      if (typeof value === 'string') fields[key] = value
    })

    const check = validateEnquiry(fields)
    const photoFiles = data.getAll('photos').filter((item): item is File => item instanceof File && item.size > 0)
    const fieldErrors: EnquiryFieldErrors = check.ok ? {} : { ...check.errors }
    if (photoFiles.length > MAX_ENQUIRY_PHOTOS) fieldErrors.photos = `Attach up to ${MAX_ENQUIRY_PHOTOS} photos.`
    setErrors(fieldErrors)
    if (Object.keys(fieldErrors).length > 0) {
      setFormError('Please check the highlighted fields.')
      focusFirstError(fieldErrors)
      return
    }
    if (!token) {
      setFormError('Please complete the security check above the button.')
      return
    }

    setStatus('sending')
    setFormError(null)
    try {
      data.delete('photos')
      for (const file of photoFiles) {
        const shrunk = await shrinkPhoto(file).catch(() => file)
        data.append('photos', shrunk, file.name.replace(/\.[^.]+$/, '') + '.jpg')
      }
      data.set('turnstileToken', token)

      const response = await fetch('/api/enquiries', { method: 'POST', body: data })
      const body = (await response.json().catch(() => null)) as { ok?: boolean; error?: string; fieldErrors?: EnquiryFieldErrors } | null
      if (response.ok && body?.ok) {
        setStatus('sent')
        form.reset()
        return
      }
      setErrors(body?.fieldErrors ?? {})
      setFormError(body?.error ?? 'Your enquiry could not be sent. Please try again, or call us.')
      if (body?.fieldErrors) focusFirstError(body.fieldErrors)
    } catch {
      setFormError('Your enquiry could not be sent. Check your connection and try again.')
    }
    setStatus('idle')
    setToken(null)
    turnstileRef.current?.reset()
  }

  if (status === 'sent') {
    return (
      <div role="status" className="flex flex-col gap-3 rounded-sm border border-border bg-card p-6">
        <CheckCircle2 aria-hidden="true" size={24} className="text-accent-ink" />
        <h2 className="font-serif text-2xl text-foreground">Thank you, your enquiry was received</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {kind === 'consign'
            ? 'We will read the details and reply by email or phone. Sending this form does not create a valuation, an offer or any obligation.'
            : 'We reply by email or phone. Any terms for a purchase or an auction are confirmed in writing before you pay.'}
        </p>
      </div>
    )
  }

  if (!turnstileSiteKey) {
    return (
      <p role="status" className="rounded-sm border border-border bg-card p-6 text-sm leading-relaxed text-muted-foreground">
        The online form is temporarily unavailable. Please email{' '}
        <a href={`mailto:${fallbackEmail}`} className="text-foreground underline underline-offset-4">{fallbackEmail}</a> or call us.
      </p>
    )
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-6" aria-describedby={formError ? 'form-error' : undefined}>
      <input type="hidden" name="kind" value={kind} />
      {listing && <input type="hidden" name="listing" value={listing.slug} />}
      {auction && <input type="hidden" name="auction" value={auction.isoDate} />}

      {(listing || auction) && (
        <p className="rounded-sm border border-border bg-muted px-4 py-3 text-sm text-foreground">
          {listing ? <>About: <span className="font-medium">{listing.title}</span></> : <>Registering interest for the auction on <span className="font-medium">{auction?.label}</span></>}
        </p>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="name" label="Full name" error={errors.name}>
          <input id="name" name="name" autoComplete="name" required maxLength={120} className={inputClass} aria-invalid={Boolean(errors.name)} aria-describedby={describedBy('name')} />
        </Field>
        <Field id="email" label="Email" error={errors.email}>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={200} className={inputClass} aria-invalid={Boolean(errors.email)} aria-describedby={describedBy('email')} />
        </Field>
      </div>
      <Field id="phone" label="Phone or WhatsApp" optional error={errors.phone}>
        <input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={24} className={inputClass} aria-invalid={Boolean(errors.phone)} aria-describedby={describedBy('phone')} />
      </Field>

      {kind === 'consign' && (
        <>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="brand" label="Brand" error={errors.brand}>
              <input id="brand" name="brand" required maxLength={80} className={inputClass} aria-invalid={Boolean(errors.brand)} aria-describedby={describedBy('brand')} />
            </Field>
            <Field id="model" label="Model" error={errors.model}>
              <input id="model" name="model" required maxLength={120} className={inputClass} aria-invalid={Boolean(errors.model)} aria-describedby={describedBy('model')} />
            </Field>
            <Field id="reference" label="Reference number" optional error={errors.reference}>
              <input id="reference" name="reference" maxLength={80} className={inputClass} aria-invalid={Boolean(errors.reference)} aria-describedby={describedBy('reference')} />
            </Field>
            <Field id="condition" label="Condition" error={errors.condition}>
              <select id="condition" name="condition" required defaultValue="" className={inputClass} aria-invalid={Boolean(errors.condition)} aria-describedby={describedBy('condition')}>
                <option value="" disabled>Choose a condition</option>
                {CONSIGN_CONDITIONS.map((value) => (
                  <option key={value} value={value}>{consignConditionLabels[value]}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field id="expectedPrice" label="Expected price in AED" optional hint="Your own figure. We do not provide valuations through this form." error={errors.expectedPrice}>
            <input id="expectedPrice" name="expectedPrice" inputMode="numeric" maxLength={12} className={inputClass} aria-invalid={Boolean(errors.expectedPrice)} aria-describedby={describedBy('expectedPrice', true)} />
          </Field>
          <Field id="photos" label="Photos" optional hint={`Up to ${MAX_ENQUIRY_PHOTOS} JPG, PNG or WebP photos: dial, case back, clasp, box and papers if you have them.`} error={errors.photos}>
            <input
              id="photos"
              name="photos"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="min-h-11 w-full text-sm text-muted-foreground file:mr-4 file:min-h-11 file:rounded-sm file:border file:border-border file:bg-card file:px-4 file:text-sm file:text-foreground"
              aria-invalid={Boolean(errors.photos)}
              aria-describedby={describedBy('photos', true)}
            />
          </Field>
        </>
      )}

      <Field id="message" label={kind === 'consign' ? 'Notes' : 'Message'} optional={kind === 'consign'} error={errors.message}>
        <textarea
          id="message"
          name="message"
          rows={5}
          maxLength={2000}
          required={kind === 'contact'}
          className={`${inputClass} min-h-32 py-3 leading-relaxed`}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={describedBy('message')}
        />
      </Field>

      <Turnstile
        ref={turnstileRef}
        siteKey={turnstileSiteKey}
        options={{ action: 'enquiry', theme: 'auto', size: 'flexible' }}
        onSuccess={setToken}
        onExpire={() => setToken(null)}
        onError={() => {
          setToken(null)
          setFormError('The security check could not load. Please refresh the page and try again.')
        }}
      />

      {formError && (
        <p id="form-error" role="alert" className="text-sm text-destructive">{formError}</p>
      )}

      <div className="flex flex-col gap-3">
        <button
          type="submit"
          disabled={status === 'sending'}
          className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-sm bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-ink disabled:opacity-60 sm:w-fit"
        >
          {status === 'sending' ? <Loader2 aria-hidden="true" size={16} className="animate-spin" /> : null}
          {status === 'sending' ? 'Sending' : kind === 'consign' ? 'Send details' : 'Send enquiry'}
          {status !== 'sending' && <ArrowRight aria-hidden="true" size={16} />}
        </button>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Please do not include card details or passwords. We use your details only to reply to this enquiry.
        </p>
      </div>
    </form>
  )
}
