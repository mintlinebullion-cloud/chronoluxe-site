'use client'

import { useEffect, useState } from 'react'

function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  return [
    { value: Math.floor(total / 86400), label: 'days' },
    { value: Math.floor((total % 86400) / 3600), label: 'hrs' },
    { value: Math.floor((total % 3600) / 60), label: 'min' },
    { value: total % 60, label: 'sec' },
  ]
}

export function AuctionCountdown({ target }: { target: string }) {
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const segments = parts(now === null ? 0 : new Date(target).getTime() - now)

  return (
    <div role="timer" aria-label="Time until the next auction starts" className="flex gap-4 font-mono tabular-nums">
      {segments.map((segment) => (
        <div key={segment.label} className="flex flex-col items-start">
          <span className="text-2xl text-primary-foreground">{now === null ? '--' : String(segment.value).padStart(2, '0')}</span>
          <span className="text-xs uppercase tracking-[0.16em] text-primary-foreground/60">{segment.label}</span>
        </div>
      ))}
    </div>
  )
}
