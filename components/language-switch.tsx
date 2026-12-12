'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { setLocale } from '@/app/actions/locale'
import type { Locale } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export function LanguageSwitch({ locale, label, text, className }: { locale: Locale; label: string; text: string; className?: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const next: Locale = locale === 'ar' ? 'en' : 'ar'

  return (
    <button
      type="button"
      aria-label={label}
      disabled={pending}
      lang={next}
      onClick={() =>
        startTransition(async () => {
          await setLocale(next)
          router.refresh()
        })
      }
      className={cn(
        'inline-flex min-h-11 items-center rounded-sm px-3 text-sm text-foreground underline-offset-4 transition-colors hover:underline disabled:opacity-60',
        next === 'ar' && 'font-arabic',
        className,
      )}
    >
      {text}
    </button>
  )
}
