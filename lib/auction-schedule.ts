import { auctionConfig } from '@/lib/auction-config'

// Asia/Dubai is UTC+4 all year with no daylight saving, so a fixed offset is exact.
const DUBAI_OFFSET_MS = 4 * 60 * 60 * 1000

export type AuctionStatus = 'upcoming' | 'live' | 'closed'

export type AuctionDate = {
  isoDate: string
  weekday: string
  dateLabel: string
  startsAt: string | null
  endsAt: string | null
  timeLabel: string | null
  status: AuctionStatus
}

export const START_TIME_PENDING = 'Start time is confirmed in writing when you register'

const pad = (value: number) => String(value).padStart(2, '0')

function parseStartTime(value: string | null) {
  const match = value ? /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value) : null
  return match ? { hours: Number(match[1]), minutes: Number(match[2]) } : null
}

const weekdayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' })
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Dubai' })

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** True when the date is a configured auction weekday that is not paused. */
export function isAuctionDate(isoDate: string) {
  const match = ISO_DATE.exec(isoDate)
  if (!match) return false
  const day = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  const roundTrip = `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`
  return roundTrip === isoDate && auctionConfig.weekdays.includes(day.getUTCDay()) && !auctionConfig.pausedDates.includes(isoDate)
}

export function describeAuctionDate(isoDate: string) {
  const match = ISO_DATE.exec(isoDate)
  if (!match) return null
  const day = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  return { weekday: weekdayFormat.format(day), dateLabel: dateFormat.format(day) }
}

export function getUpcomingAuctions(count = 6, now = new Date()): AuctionDate[] {
  const start = parseStartTime(auctionConfig.startTime)
  const duration = auctionConfig.durationMinutes && auctionConfig.durationMinutes > 0 ? auctionConfig.durationMinutes : null
  const dubaiNow = new Date(now.getTime() + DUBAI_OFFSET_MS)
  const results: AuctionDate[] = []

  for (let offset = 0; results.length < count && offset < 180; offset++) {
    const day = new Date(Date.UTC(dubaiNow.getUTCFullYear(), dubaiNow.getUTCMonth(), dubaiNow.getUTCDate() + offset))
    if (!auctionConfig.weekdays.includes(day.getUTCDay())) continue
    const isoDate = `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`
    if (auctionConfig.pausedDates.includes(isoDate)) continue

    let startsAt: string | null = null
    let endsAt: string | null = null
    let timeLabel: string | null = null
    let status: AuctionStatus = 'upcoming'

    if (start) {
      const startMs = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), start.hours, start.minutes) - DUBAI_OFFSET_MS
      const endMs = duration ? startMs + duration * 60_000 : null
      if (now.getTime() >= startMs) {
        if (endMs && now.getTime() < endMs) status = 'live'
        else continue
      }
      startsAt = new Date(startMs).toISOString()
      endsAt = endMs ? new Date(endMs).toISOString() : null
      timeLabel = endMs
        ? `${timeFormat.format(startMs)} to ${timeFormat.format(endMs)} Dubai time`
        : `${timeFormat.format(startMs)} Dubai time`
    }

    results.push({
      isoDate,
      weekday: weekdayFormat.format(day),
      dateLabel: dateFormat.format(day),
      startsAt,
      endsAt,
      timeLabel,
      status,
    })
  }

  return results
}
