// Edit this file to change the auction schedule. Times are Dubai time (Asia/Dubai).
export const auctionConfig = {
  // 0 = Sunday, 1 = Monday ... 6 = Saturday
  weekdays: [1, 4],
  // "HH:MM" in 24-hour Dubai time, e.g. "19:00". Leave null until the start time is confirmed.
  startTime: '20:00' as string | null,
  // Length of each auction in minutes. Leave null until confirmed.
  durationMinutes: 120 as number | null,
  format: 'online' as const,
  // Dates with no auction, as "YYYY-MM-DD".
  pausedDates: [] as string[],
}
