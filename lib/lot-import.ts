import { createHash } from 'node:crypto'
import { LOT_CONDITIONS, parseLotCondition, type LotCondition } from '@/lib/lot-conditions'

export const LOT_COLUMNS = [
  'lot_no', 'category', 'brand', 'model', 'reference', 'condition', 'box_and_papers', 'papers_details',
  'year', 'serial_private', 'starting_bid_AED', 'reserve_AED', 'deposit_AED', 'photo_files', 'notes', 'public_notes',
] as const

/** Columns a file may leave out. */
const OPTIONAL_COLUMNS: readonly string[] = ['public_notes']

export const MAX_LOTS = 146
/** 146 rows with every text field at its maximum stay under this, and under the 1 MB server action body limit. */
export const MAX_FILE_BYTES = 600_000

export type ParsedLot = {
  lotNo: number
  slug: string
  category: string
  brand: string
  model: string
  reference: string | null
  condition: LotCondition
  boxAndPapers: boolean
  papersDetails: string | null
  year: number | null
  serialPrivate: string | null
  startingBidAED: number | null
  reserveAED: number | null
  depositAED: number | null
  photoFiles: string[]
  notes: string | null
  publicNotes: string | null
}

export type RowIssue = { row: number; field?: string; message: string }
export type ImportCheck = { lots: ParsedLot[]; errors: RowIssue[]; warnings: RowIssue[] }

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/
const PHOTO_FILE = /^[\w .()-]{1,120}\.(jpe?g|png|webp|heic)$/i

export function hashCsv(text: string) {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

/** RFC 4180 CSV: quoted fields, doubled quotes, CRLF or LF line endings. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (char === '"') quoted = false
      else field += char
      continue
    }
    if (char === '"' && field === '') quoted = true
    else if (char === ',') { row.push(field); field = '' }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
    } else field += char
  }
  if (quoted) throw new Error('A quoted field is not closed.')
  if (field !== '' || row.length > 0) { row.push(field); rows.push(row) }
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''))
}

function slugify(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export function lotSlug(lotNo: number, brand: string, model: string) {
  return `lot-${lotNo}-${slugify(`${brand} ${model}`)}`.slice(0, 120).replace(/-+$/, '')
}

export function checkLotCsv(text: string): ImportCheck {
  const errors: RowIssue[] = []
  const warnings: RowIssue[] = []
  const lots: ParsedLot[] = []

  let rows: string[][]
  try {
    rows = parseCsv(text)
  } catch (error) {
    return { lots, warnings, errors: [{ row: 0, message: (error as Error).message }] }
  }
  if (rows.length === 0) return { lots, warnings, errors: [{ row: 0, message: 'The file is empty.' }] }

  const header = rows[0].map((cell) => cell.trim().toLowerCase())
  const expected = LOT_COLUMNS.map((column) => column.toLowerCase())
  const missing = expected.filter((column) => !header.includes(column) && !OPTIONAL_COLUMNS.includes(column))
  const unknown = header.filter((column) => !expected.includes(column))
  if (missing.length) errors.push({ row: 1, message: `Missing columns: ${missing.join(', ')}` })
  if (unknown.length) errors.push({ row: 1, message: `Unknown columns: ${unknown.join(', ')}` })
  if (errors.length) return { lots, warnings, errors }

  const body = rows.slice(1)
  if (body.length === 0) errors.push({ row: 0, message: 'The file has no lots.' })
  if (body.length > MAX_LOTS) errors.push({ row: 0, message: `The file has ${body.length} lots; the limit is ${MAX_LOTS}.` })

  const seenLots = new Set<number>()
  const seenSlugs = new Set<string>()

  body.forEach((cells, index) => {
    const row = index + 2
    const cell = (column: (typeof LOT_COLUMNS)[number]) => (cells[header.indexOf(column.toLowerCase())] ?? '').trim()
    const issue = (field: string, message: string) => errors.push({ row, field, message })

    const text = (column: (typeof LOT_COLUMNS)[number], max: number, required: boolean) => {
      const value = cell(column)
      if (CONTROL_CHARS.test(value)) { issue(column, 'Contains control characters.'); return null }
      if (value.length > max) { issue(column, `Must be ${max} characters or fewer.`); return null }
      if (required && !value) { issue(column, 'Required.'); return null }
      return value || null
    }

    const amount = (column: (typeof LOT_COLUMNS)[number]) => {
      const raw = cell(column).replace(/[\s,]/g, '').replace(/^AED/i, '')
      if (!raw) return null
      if (!/^\d{1,9}$/.test(raw) || Number(raw) < 1) { issue(column, 'Must be a whole AED amount above 0, or empty.'); return null }
      return Number(raw)
    }

    if (cells.length !== header.length) issue('row', `Has ${cells.length} cells; expected ${header.length}.`)

    const lotRaw = cell('lot_no')
    const lotNo = /^\d{1,4}$/.test(lotRaw) && Number(lotRaw) >= 1 ? Number(lotRaw) : null
    if (lotNo === null) issue('lot_no', 'Must be a whole number from 1 to 9999.')
    else if (seenLots.has(lotNo)) issue('lot_no', `Lot ${lotNo} appears more than once.`)
    else seenLots.add(lotNo)

    const category = text('category', 60, true)
    const brand = text('brand', 120, true)
    const model = text('model', 120, true)
    const reference = text('reference', 80, false)
    const papersDetails = text('papers_details', 500, false)
    const serialPrivate = text('serial_private', 80, false)
    const notes = text('notes', 2000, false)
    const publicNotes = text('public_notes', 500, false)

    const condition = parseLotCondition(cell('condition'))
    if (!condition) issue('condition', `Must be one of: ${LOT_CONDITIONS.join(', ')}.`)

    const boxRaw = cell('box_and_papers').toLowerCase()
    const boxAndPapers = ['yes', 'y', 'true', '1'].includes(boxRaw) ? true : ['no', 'n', 'false', '0'].includes(boxRaw) ? false : null
    if (boxAndPapers === null) issue('box_and_papers', 'Must be yes or no.')

    const yearRaw = cell('year')
    const year = yearRaw === '' ? null : /^\d{4}$/.test(yearRaw) && Number(yearRaw) >= 1900 && Number(yearRaw) <= 2100 ? Number(yearRaw) : undefined
    if (year === undefined) issue('year', 'Must be a four-digit year, or empty.')

    const startingBidAED = amount('starting_bid_AED')
    const reserveAED = amount('reserve_AED')
    const depositAED = amount('deposit_AED')

    const photoFiles = cell('photo_files').split(/[;|\n]/).map((name) => name.trim()).filter(Boolean)
    if (photoFiles.length > 20) issue('photo_files', 'List at most 20 file names.')
    const badPhoto = photoFiles.find((name) => !PHOTO_FILE.test(name))
    if (badPhoto) issue('photo_files', `"${badPhoto.slice(0, 60)}" is not a plain image file name (.jpg, .png, .webp, .heic).`)

    if (startingBidAED === null && !cell('starting_bid_AED')) warnings.push({ row, field: 'starting_bid_AED', message: 'No opening bid: the price block will be hidden.' })
    if (startingBidAED && reserveAED && reserveAED < startingBidAED) warnings.push({ row, field: 'reserve_AED', message: 'Reserve is below the opening bid.' })
    warnings.push({ row, field: 'photos', message: 'Shown publicly only after you upload at least one owner photo for this lot in admin.' })

    const slug = lotNo !== null && brand && model ? lotSlug(lotNo, brand, model) : null
    if (slug && seenSlugs.has(slug)) issue('slug', `Page address "${slug}" appears more than once.`)
    else if (slug) seenSlugs.add(slug)

    if (slug && lotNo !== null && category && brand && model && boxAndPapers !== null && year !== undefined && condition) {
      lots.push({
        lotNo,
        slug,
        category,
        brand,
        model,
        reference,
        condition,
        boxAndPapers,
        papersDetails,
        year,
        serialPrivate,
        startingBidAED,
        reserveAED,
        depositAED,
        photoFiles,
        notes,
        publicNotes,
      })
    }
  })

  return { lots: errors.length ? [] : lots, errors, warnings }
}
