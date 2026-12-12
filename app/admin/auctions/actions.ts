'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { requireAdmin } from '@/lib/admin-guard'
import { isEligibleLotListing } from '@/lib/auction-lots'
import { isAuctionDate } from '@/lib/auction-schedule'
import { db } from '@/lib/db'
import { auctionLots, listingAudit } from '@/lib/db/schema'
import { SLUG_PATTERN } from '@/lib/listings'

export type LotFormState = { status: 'idle' | 'saved' | 'error'; message?: string }

const WHOLE_AED = /^\d{1,9}$/

export async function addLot(_prev: LotFormState, formData: FormData): Promise<LotFormState> {
  const actor = await requireAdmin()
  const text = (name: string) => String(formData.get(name) ?? '').trim()
  const auctionDate = text('auctionDate')
  const listingSlug = text('listingSlug')
  const lotNumber = text('lotNumber')
  const low = text('estimateLowAED')
  const high = text('estimateHighAED')
  const conditionReport = text('conditionReport')
  const documents = text('documents')

  if (!isAuctionDate(auctionDate)) return { status: 'error', message: 'Choose a scheduled auction date.' }
  if (!SLUG_PATTERN.test(listingSlug)) return { status: 'error', message: 'Choose a listing.' }
  if (!/^\d{1,4}$/.test(lotNumber) || Number(lotNumber) < 1) return { status: 'error', message: 'Lot number must be a whole number from 1.' }
  if (!WHOLE_AED.test(low) || !WHOLE_AED.test(high) || Number(low) < 1) {
    return { status: 'error', message: 'Estimates must be whole AED amounts above 0, digits only.' }
  }
  if (Number(high) < Number(low)) return { status: 'error', message: 'The high estimate must be at least the low estimate.' }
  if (conditionReport.length < 1 || conditionReport.length > 4000) return { status: 'error', message: 'Write a condition report (up to 4000 characters).' }
  if (documents.length > 1000) return { status: 'error', message: 'Documents must be 1000 characters or fewer.' }
  if (!(await isEligibleLotListing(listingSlug))) {
    return { status: 'error', message: 'This listing needs a condition and at least one photo with a recorded permission before it can be a lot.' }
  }

  try {
    await db.insert(auctionLots).values({
      auctionDate,
      listingSlug,
      lotNumber: Number(lotNumber),
      estimateLowAED: Number(low),
      estimateHighAED: Number(high),
      conditionReport,
      documents: documents || null,
      createdBy: actor,
    })
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      return { status: 'error', message: 'That listing or lot number is already used for this date.' }
    }
    throw error
  }

  await db.insert(listingAudit).values({ listingSlug, actor, field: 'auctionLot', oldValue: null, newValue: `${auctionDate} lot ${lotNumber}` })
  revalidatePath('/admin/auctions')
  revalidatePath(`/auctions/${auctionDate}`)
  return { status: 'saved', message: `Lot ${lotNumber} added to ${auctionDate}.` }
}

export async function removeLot(formData: FormData) {
  const actor = await requireAdmin()
  const id = Number(formData.get('id'))
  const auctionDate = String(formData.get('auctionDate') ?? '')
  if (!Number.isInteger(id) || id < 1 || !isAuctionDate(auctionDate)) return

  const [removed] = await db
    .delete(auctionLots)
    .where(and(eq(auctionLots.id, id), eq(auctionLots.auctionDate, auctionDate)))
    .returning()
  if (removed) {
    await db.insert(listingAudit).values({ listingSlug: removed.listingSlug, actor, field: 'auctionLot', oldValue: `${auctionDate} lot ${removed.lotNumber}`, newValue: null })
  }
  revalidatePath('/admin/auctions')
  revalidatePath(`/auctions/${auctionDate}`)
}
