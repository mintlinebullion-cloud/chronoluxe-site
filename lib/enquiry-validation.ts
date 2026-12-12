import { CONDITIONS, conditionLabels, isOneOf, type Condition } from '@/lib/listing-rules'

export const MAX_ENQUIRY_PHOTOS = 5
export const CONSIGN_CONDITIONS = CONDITIONS
export const consignConditionLabels = conditionLabels

export type EnquiryFieldName =
  | 'name'
  | 'email'
  | 'phone'
  | 'message'
  | 'brand'
  | 'model'
  | 'reference'
  | 'condition'
  | 'expectedPrice'
  | 'photos'

export type EnquiryFieldErrors = Partial<Record<EnquiryFieldName, string>>

export type EnquiryInput = Record<string, string>

export type ValidEnquiry = {
  kind: 'contact' | 'consign'
  name: string
  email: string
  phone: string | null
  message: string
  listing: string | null
  auction: string | null
  details: { brand: string; model: string; reference: string | null; condition: Condition; expectedPriceAED: number | null } | null
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_PATTERN = /^\+?[\d\s()-]{7,24}$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function lengthError(value: string, min: number, max: number, label: string) {
  if (value.length < min) return min === 1 ? `Enter the ${label}.` : `Enter at least ${min} characters for the ${label}.`
  if (value.length > max) return `The ${label} must be ${max} characters or fewer.`
  return null
}

/** Shared by the browser (for inline errors) and the server (the authoritative check). */
export function validateEnquiry(input: EnquiryInput): { ok: true; value: ValidEnquiry } | { ok: false; errors: EnquiryFieldErrors } {
  const get = (key: string) => (input[key] ?? '').trim()
  // The site only organises auctions of pieces the owner holds, so consignment requests are no longer accepted.
  const kind = 'contact' as 'contact' | 'consign'
  const errors: EnquiryFieldErrors = {}

  const name = get('name')
  const nameError = lengthError(name, 2, 120, 'name')
  if (nameError) errors.name = nameError

  const email = get('email')
  if (!email) errors.email = 'Enter your email address.'
  else if (email.length > 200 || !EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address, like name@example.com.'

  const phone = get('phone')
  if (phone && !PHONE_PATTERN.test(phone)) errors.phone = 'Enter a phone number with digits only, for example +971 50 123 4567.'

  const message = get('message')
  if (kind === 'contact') {
    const messageError = lengthError(message, 10, 2000, 'message')
    if (messageError) errors.message = messageError
  } else if (message.length > 2000) {
    errors.message = 'Notes must be 2000 characters or fewer.'
  }

  let details: ValidEnquiry['details'] = null
  if (kind === 'consign') {
    const brand = get('brand')
    const model = get('model')
    const reference = get('reference')
    const condition = get('condition')
    const rawPrice = get('expectedPrice').replace(/[,\s]/g, '')

    const brandError = lengthError(brand, 2, 80, 'brand')
    if (brandError) errors.brand = brandError
    const modelError = lengthError(model, 1, 120, 'model')
    if (modelError) errors.model = modelError
    if (reference.length > 80) errors.reference = 'The reference must be 80 characters or fewer.'
    if (!isOneOf(CONSIGN_CONDITIONS, condition)) errors.condition = 'Choose the condition.'

    let expectedPriceAED: number | null = null
    if (rawPrice) {
      const value = Number(rawPrice)
      if (!/^\d+$/.test(rawPrice) || value < 1 || value > 100_000_000) errors.expectedPrice = 'Enter a whole number in AED, or leave it empty.'
      else expectedPriceAED = value
    }

    if (isOneOf(CONSIGN_CONDITIONS, condition)) {
      details = { brand, model, reference: reference || null, condition, expectedPriceAED }
    }
  }

  const listing = get('listing')
  const auction = get('auction')

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return {
    ok: true,
    value: {
      kind,
      name,
      email,
      phone: phone || null,
      message,
      listing: listing && listing.length <= 120 ? listing : null,
      auction: DATE_PATTERN.test(auction) ? auction : null,
      details,
    },
  }
}
