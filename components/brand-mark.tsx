import { cn } from '@/lib/utils'

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={cn('shrink-0', className)}>
      <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="25.5" fill="none" stroke="var(--accent)" strokeWidth="0.8" />
      <path d="M30.5 23.5 A11 11 0 1 0 30.5 40.5" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M37 21 V43 H46.5" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="miter" />
    </svg>
  )
}

export function BrandLockup({ tone = 'light', className }: { tone?: 'light' | 'dark'; className?: string }) {
  const isDark = tone === 'dark'
  return (
    <span className={cn('flex items-center gap-3', className)}>
      <BrandMark className={cn('size-10', isDark ? 'text-primary-foreground' : 'text-foreground')} />
      <span className="flex flex-col leading-none">
        <span className={cn('font-serif text-2xl', isDark ? 'text-primary-foreground' : 'text-foreground')}>Chrono Luxe</span>
        <span
          className={cn(
            'mt-1 text-[10px] uppercase tracking-[0.28em]',
            isDark ? 'text-primary-foreground/70' : 'text-muted-foreground',
          )}
        >
          Dubai
        </span>
      </span>
    </span>
  )
}
