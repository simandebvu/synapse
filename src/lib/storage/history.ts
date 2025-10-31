import { createLocalStorageNamespace } from '@/lib/storage/local-storage'
import type { FormatType } from '@/lib/chrome-ai/types'

export type ProcessingHistorySource = 'text' | 'file' | 'url' | 'unknown'

export interface ProcessingHistoryEntry {
  id: string
  createdAt: string
  source: ProcessingHistorySource
  input: {
    text: string
    charCount: number
  }
  formats: FormatType[]
  results: Partial<Record<FormatType, string>>
  favorite: boolean
  metadata?: {
    readingLevel?: string
    targetLanguage?: string
    notes?: string
  }
}

export const MAX_HISTORY_ENTRIES = 50

const HISTORY_KEY = 'entries'

export const processingHistoryStorage = createLocalStorageNamespace('synapse.processing-history')

export const loadProcessingHistory = (): ProcessingHistoryEntry[] =>
  processingHistoryStorage.get<ProcessingHistoryEntry[]>(HISTORY_KEY, []) ?? []

const trimEntries = (entries: ProcessingHistoryEntry[]) => {
  if (entries.length <= MAX_HISTORY_ENTRIES) return entries

  const trimmed = [...entries]

  while (trimmed.length > MAX_HISTORY_ENTRIES) {
    const lastIndex = [...trimmed.keys()]
      .reverse()
      .find((index) => !trimmed[index].favorite)

    if (lastIndex !== undefined) {
      trimmed.splice(lastIndex, 1)
    } else {
      trimmed.pop()
    }
  }

  return trimmed
}

export const persistProcessingHistory = (entries: ProcessingHistoryEntry[]) => {
  const trimmed = trimEntries(entries)
  processingHistoryStorage.set(HISTORY_KEY, trimmed)
  return trimmed
}

export const appendHistoryEntry = (entry: ProcessingHistoryEntry) => {
  const current = loadProcessingHistory()
  return persistProcessingHistory([entry, ...current])
}

export const updateHistoryEntry = (
  id: string,
  updater: (entry: ProcessingHistoryEntry) => ProcessingHistoryEntry
) => {
  const current = loadProcessingHistory()
  const updated = current.map((entry) => (entry.id === id ? updater(entry) : entry))
  return persistProcessingHistory(updated)
}

export const removeHistoryEntry = (id: string) => {
  const current = loadProcessingHistory()
  const updated = current.filter((entry) => entry.id !== id)
  return persistProcessingHistory(updated)
}

export const clearProcessingHistory = () => {
  processingHistoryStorage.remove(HISTORY_KEY)
  return []
}

export const subscribeToProcessingHistory = (
  listener: (entries: ProcessingHistoryEntry[]) => void
) =>
  processingHistoryStorage.subscribe<ProcessingHistoryEntry[]>(HISTORY_KEY, ({ value }) => {
    listener(Array.isArray(value) ? (value as ProcessingHistoryEntry[]) : [])
  })
