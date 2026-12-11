import { cn } from '@/lib/utils'

const minuteTicks = Array.from({ length: 12 }, (_, index) => index * 30)

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={cn('size-11 shrink-0', className)}>
      <circle cx="24" cy="24" r="22.5" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="24" cy="24" r="18.5" fill="none" className="stroke-accent" strokeWidth="0.75" />
      {minuteTicks.map((angle) => (
        <line
          key={angle}
          x1="24"
          y1={angle % 90 === 0 ? 3.2 : 3.8}
          x2="24"
          y2={angle % 90 === 0 ? 7 : 5.6}
          stroke="currentColor"
          strokeWidth={angle % 90 === 0 ? 1.4 : 0.8}
          strokeLinecap="round"
          transform={`rotate(${angle} 24 24)`}
        />
      ))}
      <text
        x="24"
        y="28.2"
        textAnchor="middle"
        fill="currentColor"
        fontSize="11.5"
        fontWeight="600"
        letterSpacing="0.6"
        fontFamily="inherit"
      >
        CL
      </text>
      <circle cx="24" cy="10.5" r="1.1" className="fill-accent" />
    </svg>
  )
}

export function BrandLogo({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'inverse' }) {
  return (
    <span className={cn('flex items-center gap-3', tone === 'inverse' ? 'text-primary-foreground' : 'text-primary', className)}>
      <BrandMark />
      <span className="flex flex-col">
        <span className="font-sans text-sm font-semibold tracking-[0.22em]">CHRONO LUXE</span>
        <span
          className={cn(
            'mt-1 text-[10px] tracking-[0.13em]',
            tone === 'inverse' ? 'text-primary-foreground/70' : 'text-muted-foreground',
          )}
        >
          DUBAI · UNITED ARAB EMIRATES
        </span>
      </span>
    </span>
  )
}
