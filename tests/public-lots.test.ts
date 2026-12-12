import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { getTableName, is, Table, View } from 'drizzle-orm'
import { getViewConfig } from 'drizzle-orm/pg-core'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const PRIVATE_COLUMNS = ['serial_private', 'reserve_aed', 'deposit_aed', 'year', 'papers_details', 'photo_files', 'notes']

type Query = { columns: string[]; source: string }
const queries: Query[] = []

const sourceName = (source: unknown) =>
  is(source, View) ? getViewConfig(source as never).name : is(source, Table) ? getTableName(source as never) : 'unknown'

vi.mock('@/lib/db', () => {
  const select = (fields: Record<string, { name: string }>) => ({
    from(source: unknown) {
      const query: Query = { columns: Object.values(fields).map((field) => field.name), source: sourceName(source) }
      queries.push(query)
      const rows = query.source === 'imported_lots_public'
        ? [{ slug: 'lot-1-rolex-submariner', lotNo: 1, category: 'watches', brand: 'Rolex', model: 'Submariner', reference: null, condition: 'New', boxAndPapers: true, startingBidAED: 40000 }]
        : []
      const chain = { where: () => chain, orderBy: () => chain, then: (resolve: (value: unknown) => void) => resolve(rows) }
      return chain
    },
  })
  return { db: { select } }
})

const loadPublicLots = () => import('@/lib/public-lots')

describe('public lot queries', () => {
  beforeEach(() => {
    queries.length = 0
  })

  it('the public view has no private columns', async () => {
    const { importedLotsPublic } = await import('@/lib/db/schema')
    const columns = Object.values(getViewConfig(importedLotsPublic).selectedFields as Record<string, { name: string }>).map((column) => column.name)
    expect(columns.length).toBeGreaterThan(0)
    for (const name of PRIVATE_COLUMNS) expect(columns).not.toContain(name)
  })

  it('never select private columns or read the admin table', async () => {
    const { getPublicImportedLots, getPublicImportedLot, isPublicImportedLotSlug } = await loadPublicLots()
    await getPublicImportedLots()
    await getPublicImportedLot('lot-1-rolex-submariner')
    await isPublicImportedLotSlug('lot-1-rolex-submariner')

    const lotQueries = queries.filter((query) => query.source.startsWith('imported_lots'))
    expect(lotQueries.length).toBeGreaterThanOrEqual(3)
    for (const query of queries) {
      expect(query.source).not.toBe('imported_lots')
      for (const name of PRIVATE_COLUMNS) expect(query.columns).not.toContain(name)
    }
  })

  it('hides a lot with no owner photo', async () => {
    const { getPublicImportedLots, getPublicImportedLot } = await loadPublicLots()
    expect(await getPublicImportedLots()).toEqual([])
    expect(await getPublicImportedLot('lot-1-rolex-submariner')).toBeNull()
  })

  it('only admin code references the admin table', () => {
    const root = join(__dirname, '..')
    const offenders: string[] = []
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (['node_modules', '.next', '.git', 'tests'].includes(name)) continue
        const path = join(dir, name)
        if (statSync(path).isDirectory()) walk(path)
        else if (/\.(ts|tsx)$/.test(name) && readFileSync(path, 'utf8').includes('importedLotsAdmin')) offenders.push(relative(root, path).replace(/\\/g, '/'))
      }
    }
    for (const dir of ['app', 'components', 'lib']) walk(join(root, dir))
    expect(offenders.sort()).toEqual(['app/admin/import/actions.ts', 'app/admin/import/page.tsx', 'lib/db/schema.ts'])
  })
})
