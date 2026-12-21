import { useSyncExternalStore } from 'react'
import { z } from 'zod'

// The API has no endpoint to list links, so this browser remembers the ones it created
const STORAGE_KEY = 'short-links'
export const MAX_ENTRIES = 50

const entrySchema = z.object({
  shortCode: z.string(),
  shortUrl: z.string(),
  originalUrl: z.string(),
  createdAt: z.string(),
})

export type HistoryEntry = z.infer<typeof entrySchema>

const listeners = new Set<() => void>()
let cachedRaw: string | null = null
let cachedEntries: HistoryEntry[] = []

function readRaw() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null // storage is blocked
  }
}

export function readHistory() {
  const raw = readRaw()
  if (raw === cachedRaw) return cachedEntries

  cachedRaw = raw
  cachedEntries = []
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]')
    if (Array.isArray(parsed)) {
      // Skip damaged entries and keep the rest
      cachedEntries = parsed.flatMap((item) => entrySchema.safeParse(item).data ?? [])
    }
  } catch {
    // Not JSON: start over
  }
  return cachedEntries
}

function write(entries: HistoryEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)))
  } catch {
    // Storage is full or blocked; the new link is still shown in the result card
  }
  listeners.forEach((listener) => listener())
}

export function addToHistory(entry: HistoryEntry) {
  write([entry, ...readHistory().filter((item) => item.shortCode !== entry.shortCode)])
}

export function removeFromHistory(shortCode: string) {
  write(readHistory().filter((item) => item.shortCode !== shortCode))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener) // changes made in other tabs
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function useHistory() {
  return useSyncExternalStore(subscribe, readHistory)
}
