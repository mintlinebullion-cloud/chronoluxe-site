'use server'

import { revalidatePath } from 'next/cache'
import { inArray, sql } from 'drizzle-orm'
import { requireAdmin } from '@/lib/admin-guard'
import { db } from '@/lib/db'
import { importedLotsAdmin, lotImportAudit } from '@/lib/db/schema'
import { MAX_FILE_BYTES, checkLotCsv, hashCsv, type ParsedLot, type RowIssue } from '@/lib/lot-import'

export type PreviewRow = Omit<ParsedLot, 'serialPrivate' | 'notes' | 'papersDetails'> & { serialLast4: string | null; hasNotes: boolean; hasPapersDetails: boolean }

export type ImportState =
  | { status: 'idle' }
  | { status: 'error'; message: string; errors?: RowIssue[] }
  | { status: 'preview'; fileName: string; hash: string; csv: string; rows: PreviewRow[]; warnings: RowIssue[]; existingLots: number[] }
  | { status: 'committed'; inserted: number; updated: number }

const UPSERT_FIELDS = [
  'slug', 'category', 'brand', 'model', 'reference', 'condition', 'boxAndPapers', 'startingBidAED', 'papersDetails',
  'year', 'serialPrivate', 'reserveAED', 'depositAED', 'photoFiles', 'notes', 'publicNotes', 'importId',
] as const

const MIGRATION_HINT = 'The import tables do not exist yet. Run scripts/006-imported-lots.sql first.'

const CONDITION_HINT = 'The database is not ready for these columns yet. Run scripts/007-lot-condition.sql first.'

function errorCode(error: unknown) {
  const { code, cause } = (error ?? {}) as { code?: string; cause?: { code?: string } }
  return code ?? cause?.code
}

function isMissingTable(error: unknown) {
  return errorCode(error) === '42P01'
}

/** 42703: public_notes is missing. 23514: the old New-only check is still in place. */
function needsConditionMigration(error: unknown) {
  return errorCode(error) === '42703' || errorCode(error) === '23514'
}

function toPreviewRow(lot: ParsedLot): PreviewRow {
  const { serialPrivate, notes, papersDetails, ...rest } = lot
  return { ...rest, serialLast4: serialPrivate ? serialPrivate.slice(-4) : null, hasNotes: Boolean(notes), hasPapersDetails: Boolean(papersDetails) }
}

async function audit(entry: typeof lotImportAudit.$inferInsert) {
  const [row] = await db.insert(lotImportAudit).values(entry).returning({ id: lotImportAudit.id })
  return row.id
}

export async function previewImport(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const actor = await requireAdmin()
  const file = formData.get('file')
  if (!(file instanceof File) || file.size === 0) return { status: 'error', message: 'Choose a CSV file.' }
  if (file.size > MAX_FILE_BYTES) return { status: 'error', message: `The file is larger than ${MAX_FILE_BYTES / 1000} KB.` }
  if (!/\.csv$/i.test(file.name)) return { status: 'error', message: 'The file must be a .csv export of your spreadsheet.' }

  const csv = await file.text()
  const hash = hashCsv(csv)
  const fileName = file.name.slice(0, 200)
  const check = checkLotCsv(csv)

  try {
    if (check.errors.length) {
      await audit({ actor, action: 'rejected', fileName, fileSha256: hash, rowCount: 0, errors: check.errors.slice(0, 100) })
      return { status: 'error', message: 'The file has problems. Nothing was saved.', errors: check.errors }
    }
    await audit({ actor, action: 'preview', fileName, fileSha256: hash, rowCount: check.lots.length, lotNumbers: check.lots.map((lot) => lot.lotNo) })
    const existing = await db
      .select({ lotNo: importedLotsAdmin.lotNo })
      .from(importedLotsAdmin)
      .where(inArray(importedLotsAdmin.lotNo, check.lots.map((lot) => lot.lotNo)))
    return {
      status: 'preview',
      fileName,
      hash,
      csv,
      rows: check.lots.map(toPreviewRow),
      warnings: check.warnings,
      existingLots: existing.map((row) => row.lotNo),
    }
  } catch (error) {
    if (isMissingTable(error)) return { status: 'error', message: MIGRATION_HINT }
    throw error
  }
}

export async function commitImport(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const actor = await requireAdmin()
  const csv = String(formData.get('csv') ?? '')
  const expectedHash = String(formData.get('hash') ?? '')
  const fileName = String(formData.get('fileName') ?? '').slice(0, 200)

  if (!csv || Buffer.byteLength(csv, 'utf8') > MAX_FILE_BYTES) return { status: 'error', message: 'Preview the file again before saving.' }
  const hash = hashCsv(csv)
  if (hash !== expectedHash) return { status: 'error', message: 'The file changed after the preview. Preview it again.' }

  const check = checkLotCsv(csv)
  if (check.errors.length) return { status: 'error', message: 'The file has problems. Nothing was saved.', errors: check.errors }

  try {
    const result = await db.transaction(async (tx) => {
      const lotNumbers = check.lots.map((lot) => lot.lotNo)
      const existing = new Set(
        (await tx.select({ lotNo: importedLotsAdmin.lotNo }).from(importedLotsAdmin).where(inArray(importedLotsAdmin.lotNo, lotNumbers))).map((row) => row.lotNo),
      )
      const updated = lotNumbers.filter((lotNo) => existing.has(lotNo)).length
      const inserted = lotNumbers.length - updated

      const [auditRow] = await tx
        .insert(lotImportAudit)
        .values({ actor, action: 'committed', fileName, fileSha256: hash, rowCount: lotNumbers.length, inserted, updated, lotNumbers })
        .returning({ id: lotImportAudit.id })

      const rows = check.lots.map((lot) => ({
        lotNo: lot.lotNo,
        slug: lot.slug,
          category: lot.category,
          brand: lot.brand,
          model: lot.model,
          reference: lot.reference,
          condition: lot.condition,
          boxAndPapers: lot.boxAndPapers,
          startingBidAED: lot.startingBidAED,
          papersDetails: lot.papersDetails,
          year: lot.year,
          serialPrivate: lot.serialPrivate,
          reserveAED: lot.reserveAED,
          depositAED: lot.depositAED,
          photoFiles: lot.photoFiles,
        notes: lot.notes,
        publicNotes: lot.publicNotes,
        importId: auditRow.id,
      }))
      // One statement for the whole batch: lot numbers are unique within the file, so no row is touched twice.
      await tx
        .insert(importedLotsAdmin)
        .values(rows)
        .onConflictDoUpdate({
          target: importedLotsAdmin.lotNo,
          set: {
            ...Object.fromEntries(UPSERT_FIELDS.map((field) => [field, sql.raw(`excluded."${importedLotsAdmin[field].name}"`)])),
            updatedAt: sql`now()`,
          },
        })
      return { inserted, updated }
    })

    revalidatePath('/')
    revalidatePath('/auctions')
    revalidatePath('/lots/[slug]', 'page')
    revalidatePath('/admin/import')
    return { status: 'committed', ...result }
  } catch (error) {
    if (isMissingTable(error)) return { status: 'error', message: MIGRATION_HINT }
    if (needsConditionMigration(error)) return { status: 'error', message: CONDITION_HINT }
    if (errorCode(error) === '23505') return { status: 'error', message: 'Two lots produce the same page address. Change a brand or model and try again.' }
    throw error
  }
}
