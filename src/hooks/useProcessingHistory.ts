import { useCallback, useEffect, useState } from 'react'
import type { FormatType } from '@/lib/chrome-ai/types'
import {
  appendHistoryEntry,
  clearProcessingHistory,
  loadProcessingHistory,
  subscribeToProcessingHistory,
  updateHistoryEntry,
  type ProcessingHistoryEntry,
  type ProcessingHistorySource,
} from '@/lib/storage/history'

const generateId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `history-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
}

export interface AddHistoryEntryParams {
  source: ProcessingHistorySource
  inputText: string
  formats: FormatType[]
  results: ProcessingHistoryEntry['results']
  metadata?: ProcessingHistoryEntry['metadata']
}

export interface UseProcessingHistory {
  entries: ProcessingHistoryEntry[]
  addEntry: (params: AddHistoryEntryParams) => ProcessingHistoryEntry | null
  toggleFavorite: (id: string) => void
  clearHistory: () => void
  getExportPayload: () => string
}

export const useProcessingHistory = (): UseProcessingHistory => {
  const [entries, setEntries] = useState<ProcessingHistoryEntry[]>([])

  useEffect(() => {
    setEntries(loadProcessingHistory())

    const unsubscribe = subscribeToProcessingHistory((nextEntries) => {
      setEntries(nextEntries)
    })

    return () => {
      unsubscribe?.()
    }
  }, [])

  const addEntry = useCallback(
    ({ source, inputText, formats, results, metadata }: AddHistoryEntryParams) => {
      if (!inputText.trim()) {
        return null
      }

      const entry: ProcessingHistoryEntry = {
        id: generateId(),
        createdAt: new Date().toISOString(),
        source,
        input: {
          text: inputText,
          charCount: inputText.length,
        },
        formats,
        results,
        favorite: false,
        metadata,
      }

      const updated = appendHistoryEntry(entry)
      setEntries(updated)
      return entry
    },
    []
  )

  const toggleFavorite = useCallback((id: string) => {
    const updated = updateHistoryEntry(id, (entry) => ({
      ...entry,
      favorite: !entry.favorite,
    }))
    setEntries(updated)
  }, [])

  const clearHistory = useCallback(() => {
    clearProcessingHistory()
    setEntries([])
  }, [])

  const getExportPayload = useCallback(() => {
    return JSON.stringify(entries, null, 2)
  }, [entries])

  return {
    entries,
    addEntry,
    toggleFavorite,
    clearHistory,
    getExportPayload,
  }
}
