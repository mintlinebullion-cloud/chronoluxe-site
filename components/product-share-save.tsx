'use client'

import { useSyncExternalStore, useState } from 'react'
import { Bookmark, BookmarkCheck, Check, Share2 } from 'lucide-react'

const STORAGE_KEY = 'chronoluxe:saved'
const listeners = new Set<() => void>()

function readSaved(): string[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').slice(0, 100) : []
  } catch {
    return []
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function ProductShareSave({ slug, title }: { slug: string; title: string }) {
  const saved = useSyncExternalStore(
    subscribe,
    () => readSaved().includes(slug),
    () => false,
  )
  const [shareNote, setShareNote] = useState<string | null>(null)

  function toggleSave() {
    const current = readSaved()
    const next = current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      return
    }
    listeners.forEach((listener) => listener())
  }

  async function share() {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setShareNote('Link copied')
    } catch {
      setShareNote(null)
    }
  }

  const buttonClass =
    'inline-flex min-h-11 items-center justify-center gap-2 px-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'

  return (
    <div className="flex flex-wrap items-center gap-x-4">
      <button type="button" onClick={share} className={buttonClass}>
        {shareNote ? <Check aria-hidden="true" size={16} /> : <Share2 aria-hidden="true" size={16} />}
        {shareNote ?? 'Share'}
      </button>
      <button type="button" onClick={toggleSave} aria-pressed={saved} className={buttonClass}>
        {saved ? <BookmarkCheck aria-hidden="true" size={16} /> : <Bookmark aria-hidden="true" size={16} />}
        {saved ? 'Saved on this device' : 'Save for later'}
      </button>
      <span aria-live="polite" className="sr-only">
        {shareNote}
      </span>
    </div>
  )
}
