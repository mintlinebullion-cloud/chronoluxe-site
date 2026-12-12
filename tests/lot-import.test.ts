import { describe, expect, it } from 'vitest'
import { LOT_COLUMNS, MAX_FILE_BYTES, MAX_LOTS, checkLotCsv } from '@/lib/lot-import'

type Row = Partial<Record<(typeof LOT_COLUMNS)[number], string>>

function row(lotNo: number, overrides: Row = {}): Row {
  return {
    lot_no: String(lotNo),
    category: 'watches',
    brand: 'Rolex',
    model: `Submariner ${lotNo}`,
    reference: '126610LN',
    condition: 'New',
    box_and_papers: 'yes',
    papers_details: 'Warranty card dated 2026',
    year: '2026',
    serial_private: `SN-PRIVATE-${String(lotNo).padStart(6, '0')}`,
    starting_bid_AED: '40000',
    reserve_AED: '45000',
    deposit_AED: '5000',
    photo_files: `lot-${lotNo}-front.jpg;lot-${lotNo}-back.jpg`,
    notes: 'Private note',
    ...overrides,
  }
}

const quote = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)

function csv(rows: Row[]) {
  return [LOT_COLUMNS.join(','), ...rows.map((r) => LOT_COLUMNS.map((column) => quote(r[column] ?? '')).join(','))].join('\n')
}

const lots = (count: number) => Array.from({ length: count }, (_, index) => row(index + 1))

describe('lot CSV import', () => {
  it('allows 146 lots per file', () => {
    expect(MAX_LOTS).toBe(146)
  })

  it('accepts 146 rows in one batch', () => {
    const result = checkLotCsv(csv(lots(146)))
    expect(result.errors).toEqual([])
    expect(result.lots).toHaveLength(146)
    expect(new Set(result.lots.map((lot) => lot.slug)).size).toBe(146)
  })

  it('rejects 147 rows and saves none', () => {
    const result = checkLotCsv(csv(lots(147)))
    expect(result.errors).toContainEqual({ row: 0, message: 'The file has 147 lots; the limit is 146.' })
    expect(result.lots).toEqual([])
  })

  it('rejects the whole batch when one row is invalid', () => {
    const rows = lots(146)
    rows[72] = row(73, { condition: 'Used' })
    const result = checkLotCsv(csv(rows))
    expect(result.errors).toEqual([{ row: 74, field: 'condition', message: 'Must be one of: New, Unworn, Pre-owned - excellent, Pre-owned - good, Pre-owned - fair.' }])
    expect(result.lots).toEqual([])
  })

  it('keeps the real condition and public note', () => {
    const result = checkLotCsv(csv([row(1, { condition: 'pre-owned - GOOD', public_notes: 'Aftermarket diamond setting' })]))
    expect(result.errors).toEqual([])
    expect(result.lots[0]).toMatchObject({ condition: 'Pre-owned - good', publicNotes: 'Aftermarket diamond setting' })
  })

  it('accepts a file without the optional public_notes column', () => {
    const columns = LOT_COLUMNS.filter((column) => column !== 'public_notes')
    const record = row(1)
    const result = checkLotCsv([columns.join(','), columns.map((column) => quote(record[column] ?? '')).join(',')].join('\n'))
    expect(result.errors).toEqual([])
    expect(result.lots).toHaveLength(1)
  })

  it('rejects duplicate lot numbers', () => {
    const rows = lots(10)
    rows[9] = row(3)
    const result = checkLotCsv(csv(rows))
    expect(result.errors).toContainEqual({ row: 11, field: 'lot_no', message: 'Lot 3 appears more than once.' })
    expect(result.lots).toEqual([])
  })

  it('rejects duplicate page addresses', () => {
    const longModel = 'x'.repeat(119)
    const rows = [row(1, { model: `${longModel}a` }), row(2), row(1, { model: `${longModel}b` })]
    const result = checkLotCsv(csv(rows))
    expect(result.errors.some((issue) => issue.field === 'slug' || issue.field === 'lot_no')).toBe(true)
    expect(result.lots).toEqual([])
  })

  it('rejects photo URLs; only plain file names are accepted', () => {
    for (const value of ['https://brand.example.com/watch.jpg', '//cdn.example.com/a.png', 'images/a.jpg']) {
      const result = checkLotCsv(csv([row(1, { photo_files: value })]))
      expect(result.errors.map((issue) => issue.field)).toContain('photo_files')
      expect(result.lots).toEqual([])
    }
  })

  it('fits 146 rows at maximum field lengths within the file size limit', () => {
    const max = (n: number) => 'a'.repeat(n)
    const rows = lots(146).map((r, index) =>
      ({ ...r, category: max(60), brand: max(120), model: `${max(115)}${index}`, reference: max(80), papers_details: max(500), serial_private: max(80), notes: max(2000) }),
    )
    const text = csv(rows)
    expect(Buffer.byteLength(text, 'utf8')).toBeLessThan(MAX_FILE_BYTES)
    expect(checkLotCsv(text).lots).toHaveLength(146)
  })
})
