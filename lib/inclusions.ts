import 'server-only'

import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { listingInclusions } from '@/lib/db/schema'
import { EMPTY_INCLUSIONS, type Inclusions } from '@/lib/inclusion-fields'

export async function getInclusions(slug: string): Promise<Inclusions> {
  try {
    const [row] = await db.select().from(listingInclusions).where(eq(listingInclusions.slug, slug))
    if (!row) return EMPTY_INCLUSIONS
    return { box: row.box, papers: row.papers, conditionReport: row.conditionReport, invoice: row.invoice }
  } catch (error) {
    console.error('Inclusions lookup failed', error)
    return EMPTY_INCLUSIONS
  }
}
