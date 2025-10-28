/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'

// Mock the history module
vi.mock('@/lib/storage/history', () => ({
  appendHistoryEntry: vi.fn(),
  clearProcessingHistory: vi.fn(),
  loadProcessingHistory: vi.fn(),
  subscribeToProcessingHistory: vi.fn(),
  updateHistoryEntry: vi.fn(),
}))

import { useProcessingHistory } from './useProcessingHistory'
import {
  appendHistoryEntry,
  clearProcessingHistory,
  loadProcessingHistory,
  subscribeToProcessingHistory,
  updateHistoryEntry,
  type ProcessingHistoryEntry,
} from '@/lib/storage/history'

describe('useProcessingHistory', () => {
  const mockEntry: ProcessingHistoryEntry = {
    id: 'test-id-1',
    createdAt: '2024-01-01T00:00:00.000Z',
    source: 'text-input',
    input: {
      text: 'Test input',
      charCount: 10,
    },
    formats: ['markdown'],
    results: {
      markdown: 'Test output',
    },
    favorite: false,
  }

  const mockEntry2: ProcessingHistoryEntry = {
    id: 'test-id-2',
    createdAt: '2024-01-02T00:00:00.000Z',
    source: 'file-upload',
    input: {
      text: 'Second input',
      charCount: 12,
    },
    formats: ['html'],
    results: {
      html: '<p>Test</p>',
    },
    favorite: false,
  }

  beforeEach(() => {
    vi.mocked(loadProcessingHistory).mockReturnValue([mockEntry])
    vi.mocked(subscribeToProcessingHistory).mockReturnValue(() => {})
    vi.mocked(appendHistoryEntry).mockReturnValue([mockEntry])
    vi.mocked(updateHistoryEntry).mockReturnValue([mockEntry])
    vi.mocked(clearProcessingHistory).mockReturnValue(undefined)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('initialization', () => {
    it('should load initial history from storage', () => {
      const { result } = renderHook(() => useProcessingHistory())

      expect(loadProcessingHistory).toHaveBeenCalled()
      expect(result.current.entries).toEqual([mockEntry])
    })

    it('should subscribe to history changes', () => {
      renderHook(() => useProcessingHistory())

      expect(subscribeToProcessingHistory).toHaveBeenCalled()
    })

    it('should handle empty initial history', () => {
      vi.mocked(loadProcessingHistory).mockReturnValue([])

      const { result } = renderHook(() => useProcessingHistory())

      expect(result.current.entries).toEqual([])
    })
  })

  describe('addEntry', () => {
    it('should add a new entry', () => {
      const newEntry = {
        ...mockEntry2,
        id: expect.any(String),
        createdAt: expect.any(String),
      }
      vi.mocked(appendHistoryEntry).mockReturnValue([mockEntry, newEntry])

      const { result } = renderHook(() => useProcessingHistory())

      let addedEntry: ProcessingHistoryEntry | null = null
      act(() => {
        addedEntry = result.current.addEntry({
          source: 'file-upload',
          inputText: 'Second input',
          formats: ['html'],
          results: {
            html: '<p>Test</p>',
          },
        })
      })

      expect(appendHistoryEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          id: expect.any(String),
          createdAt: expect.any(String),
          source: 'file-upload',
          input: {
            text: 'Second input',
            charCount: 12,
          },
          formats: ['html'],
          results: {
            html: '<p>Test</p>',
          },
          favorite: false,
        })
      )
      expect(addedEntry).not.toBeNull()
      expect(addedEntry?.input.text).toBe('Second input')
    })

    it('should add entry with metadata', () => {
      const { result } = renderHook(() => useProcessingHistory())

      act(() => {
        result.current.addEntry({
          source: 'text-input',
          inputText: 'Test',
          formats: ['markdown'],
          results: { markdown: 'Test' },
          metadata: {
            fileName: 'test.txt',
            fileSize: 1000,
          },
        })
      })

      expect(appendHistoryEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: {
            fileName: 'test.txt',
            fileSize: 1000,
          },
        })
      )
    })

    it('should return null for empty input text', () => {
      const { result } = renderHook(() => useProcessingHistory())

      let addedEntry: ProcessingHistoryEntry | null = null
      act(() => {
        addedEntry = result.current.addEntry({
          source: 'text-input',
          inputText: '',
          formats: ['markdown'],
          results: {},
        })
      })

      expect(addedEntry).toBeNull()
      expect(appendHistoryEntry).not.toHaveBeenCalled()
    })

    it('should return null for whitespace-only input text', () => {
      const { result } = renderHook(() => useProcessingHistory())

      let addedEntry: ProcessingHistoryEntry | null = null
      act(() => {
        addedEntry = result.current.addEntry({
          source: 'text-input',
          inputText: '   \n  ',
          formats: ['markdown'],
          results: {},
        })
      })

      expect(addedEntry).toBeNull()
      expect(appendHistoryEntry).not.toHaveBeenCalled()
    })

    it('should generate unique IDs for entries', () => {
      const { result } = renderHook(() => useProcessingHistory())

      const ids: string[] = []

      act(() => {
        const entry1 = result.current.addEntry({
          source: 'text-input',
          inputText: 'Test 1',
          formats: ['markdown'],
          results: {},
        })
        ids.push(entry1?.id || '')
      })

      act(() => {
        const entry2 = result.current.addEntry({
          source: 'text-input',
          inputText: 'Test 2',
          formats: ['markdown'],
          results: {},
        })
        ids.push(entry2?.id || '')
      })

      expect(ids[0]).not.toBe(ids[1])
      expect(ids[0]).toBeTruthy()
      expect(ids[1]).toBeTruthy()
    })

    it('should update state with new entries', () => {
      vi.mocked(appendHistoryEntry).mockReturnValue([mockEntry, mockEntry2])

      const { result } = renderHook(() => useProcessingHistory())

      act(() => {
        result.current.addEntry({
          source: 'file-upload',
          inputText: 'Second input',
          formats: ['html'],
          results: { html: '<p>Test</p>' },
        })
      })

      expect(result.current.entries).toHaveLength(2)
    })
  })

  describe('toggleFavorite', () => {
    it('should toggle favorite status', () => {
      const updatedEntry = { ...mockEntry, favorite: true }
      vi.mocked(updateHistoryEntry).mockReturnValue([updatedEntry])

      const { result } = renderHook(() => useProcessingHistory())

      act(() => {
        result.current.toggleFavorite('test-id-1')
      })

      expect(updateHistoryEntry).toHaveBeenCalledWith('test-id-1', expect.any(Function))
      expect(result.current.entries[0].favorite).toBe(true)
    })

    it('should toggle favorite back to false', () => {
      const favoriteEntry = { ...mockEntry, favorite: true }
      vi.mocked(loadProcessingHistory).mockReturnValue([favoriteEntry])
      vi.mocked(updateHistoryEntry).mockReturnValue([{ ...favoriteEntry, favorite: false }])

      const { result } = renderHook(() => useProcessingHistory())

      expect(result.current.entries[0].favorite).toBe(true)

      act(() => {
        result.current.toggleFavorite('test-id-1')
      })

      expect(result.current.entries[0].favorite).toBe(false)
    })

    it('should pass update function to updateHistoryEntry', () => {
      const { result } = renderHook(() => useProcessingHistory())

      act(() => {
        result.current.toggleFavorite('test-id-1')
      })

      const updateFn = vi.mocked(updateHistoryEntry).mock.calls[0][1]
      const updatedEntry = updateFn(mockEntry)

      expect(updatedEntry.favorite).toBe(true)
      expect(updatedEntry.id).toBe(mockEntry.id)
    })
  })

  describe('clearHistory', () => {
    it('should clear all entries', () => {
      const { result } = renderHook(() => useProcessingHistory())

      expect(result.current.entries).toHaveLength(1)

      act(() => {
        result.current.clearHistory()
      })

      expect(clearProcessingHistory).toHaveBeenCalled()
      expect(result.current.entries).toEqual([])
    })
  })

  describe('getExportPayload', () => {
    it('should export entries as JSON', () => {
      const { result } = renderHook(() => useProcessingHistory())

      const payload = result.current.getExportPayload()

      expect(payload).toBe(JSON.stringify([mockEntry], null, 2))
    })

    it('should export empty array when no entries', () => {
      vi.mocked(loadProcessingHistory).mockReturnValue([])

      const { result } = renderHook(() => useProcessingHistory())

      const payload = result.current.getExportPayload()

      expect(payload).toBe(JSON.stringify([], null, 2))
    })

    it('should export multiple entries', () => {
      vi.mocked(loadProcessingHistory).mockReturnValue([mockEntry, mockEntry2])

      const { result } = renderHook(() => useProcessingHistory())

      const payload = result.current.getExportPayload()

      expect(payload).toBe(JSON.stringify([mockEntry, mockEntry2], null, 2))
      expect(JSON.parse(payload)).toHaveLength(2)
    })
  })

  describe('subscription', () => {
    it('should update entries when subscription fires', () => {
      let callback: ((entries: ProcessingHistoryEntry[]) => void) | null = null
      vi.mocked(subscribeToProcessingHistory).mockImplementation((cb) => {
        callback = cb
        return () => {}
      })

      const { result } = renderHook(() => useProcessingHistory())

      expect(result.current.entries).toEqual([mockEntry])

      // Simulate subscription update
      act(() => {
        callback?.([mockEntry, mockEntry2])
      })

      expect(result.current.entries).toEqual([mockEntry, mockEntry2])
    })
  })

  describe('cleanup', () => {
    it('should unsubscribe on unmount', () => {
      const unsubscribe = vi.fn()
      vi.mocked(subscribeToProcessingHistory).mockReturnValue(unsubscribe)

      const { unmount } = renderHook(() => useProcessingHistory())

      unmount()

      expect(unsubscribe).toHaveBeenCalled()
    })

    it('should handle null unsubscribe function', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.mocked(subscribeToProcessingHistory).mockReturnValue(null as any)

      const { unmount } = renderHook(() => useProcessingHistory())

      // Should not throw
      expect(() => unmount()).not.toThrow()
    })
  })
})
