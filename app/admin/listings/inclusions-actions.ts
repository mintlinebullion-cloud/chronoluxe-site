'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { requireAdmin } from '@/lib/admin-guard'
import { db } from '@/lib/db'
import { listingAudit, listingInclusions } from '@/lib/db/schema'
import { INCLUSION_FIELDS, type InclusionKey, type Inclusions } from '@/lib/inclusion-fields'
import { SLUG_PATTERN, getProductEntry } from '@/lib/listings'

export type InclusionsState = { ok?: boolean; error?: string; savedAt?: number }

function parseChoice(value: FormDataEntryValue | null): boolean | null | undefined {
  if (value === 'yes') return true
  if (value === 'no') return false
  if (value === '' || value === null) return null
  return undefined
}

const label = (value: boolean | null) => (value === null ? null : value ? 'included' : 'not included')

export async function saveInclusions(_prev: InclusionsState, formData: FormData): Promise<InclusionsState> {
  const actor = await requireAdmin()
  const slug = String(formData.get('slug') ?? '')
  if (!SLUG_PATTERN.test(slug) || !(await getProductEntry(slug))) return { error: 'Listing not found.' }

  const next = {} as Inclusions
  for (const { key } of INCLUSION_FIELDS) {
    const choice = parseChoice(formData.get(key))
    if (choice === undefined) return { error: 'Choose Not set, Included or Not included for each item.' }
    next[key] = choice
  }

  const [current] = await db.select().from(listingInclusions).where(eq(listingInclusions.slug, slug))
  const changes = INCLUSION_FIELDS.filter(({ key }) => (current?.[key as InclusionKey] ?? null) !== next[key])
  if (changes.length === 0) return { ok: true, savedAt: Date.now() }

  const now = new Date()
  await db.transaction(async (tx) => {
    await tx
      .insert(listingInclusions)
      .values({ slug, ...next, updatedBy: actor, updatedAt: now })
      .onConflictDoUpdate({ target: listingInclusions.slug, set: { ...next, updatedBy: actor, updatedAt: now } })
    await tx.insert(listingAudit).values(
      changes.map(({ key }) => ({
        listingSlug: slug,
        actor,
        field: `included.${key}`,
        oldValue: label(current?.[key as InclusionKey] ?? null),
        newValue: label(next[key]),
      })),
    )
  })

  revalidatePath(`/admin/listings/${slug}`)
  revalidatePath(`/product/${slug}`)
  return { ok: true, savedAt: Date.now() }
}
