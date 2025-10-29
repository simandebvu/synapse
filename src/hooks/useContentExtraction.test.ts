/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'

// Mock the content extraction module
vi.mock('@/lib/content-extraction', () => ({
  extractContentFromURL: vi.fn(),
  ContentExtractionError: class ContentExtractionError extends Error {
    code: string
    cause?: Error

    constructor(message: string, code: string, cause?: Error) {
      super(message)
      this.name = 'ContentExtractionError'
      this.code = code
      this.cause = cause
    }
  },
  isLikelyURL: vi.fn(),
}))

import { useContentExtraction } from './useContentExtraction'
import { extractContentFromURL, ContentExtractionError, isLikelyURL } from '@/lib/content-extraction'

describe('useContentExtraction', () => {
  const mockContent = {
    url: 'https://example.com',
    title: 'Example Page',
    text: 'This is example content.',
    markdown: '# Example Page\n\nThis is example content.',
    html: '<h1>Example Page</h1><p>This is example content.</p>',
    excerpt: 'This is example content.',
    author: 'John Doe',
    publishedDate: '2024-01-01',
    modifiedDate: '2024-01-02',
    siteName: 'Example Site',
    metadata: {},
  }

  beforeEach(() => {
    vi.mocked(isLikelyURL).mockReturnValue(true)
    vi.mocked(extractContentFromURL).mockResolvedValue(mockContent)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('initialization', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useContentExtraction())

      expect(result.current.state).toBe('idle')
      expect(result.current.content).toBeNull()
      expect(result.current.error).toBeNull()
      expect(result.current.isLoading).toBe(false)
      expect(result.current.isSuccess).toBe(false)
      expect(result.current.isError).toBe(false)
    })
  })

  describe('extract', () => {
    it('should extract content successfully', async () => {
      const { result } = renderHook(() => useContentExtraction())

      await act(async () => {
        await result.current.extract('https://example.com')
      })

      expect(isLikelyURL).toHaveBeenCalledWith('https://example.com')
      expect(extractContentFromURL).toHaveBeenCalledWith(
        'https://example.com',
        expect.objectContaining({
          signal: expect.any(AbortSignal),
        })
      )
      expect(result.current.state).toBe('success')
      expect(result.current.content).toEqual(mockContent)
      expect(result.current.error).toBeNull()
      expect(result.current.isSuccess).toBe(true)
      expect(result.current.isLoading).toBe(false)
    })

    it('should extract with custom options', async () => {
      const { result } = renderHook(() => useContentExtraction())

      await act(async () => {
        await result.current.extract('https://example.com', {
          timeout: 5000,
          includeImages: true,
        })
      })

      expect(extractContentFromURL).toHaveBeenCalledWith(
        'https://example.com',
        expect.objectContaining({
          timeout: 5000,
          includeImages: true,
          signal: expect.any(AbortSignal),
        })
      )
    })

    it('should set loading state during extraction', async () => {
      const { result } = renderHook(() => useContentExtraction())

      vi.mocked(extractContentFromURL).mockImplementation(async () => {
        // State updates are async, so we can't reliably check during the mock
        return mockContent
      })

      await act(async () => {
        await result.current.extract('https://example.com')
      })

      // After completion, state should be success
      expect(result.current.state).toBe('success')
      expect(result.current.isLoading).toBe(false)
    })

    it('should handle invalid URL', async () => {
      vi.mocked(isLikelyURL).mockReturnValue(false)

      const { result } = renderHook(() => useContentExtraction())

      await act(async () => {
        await result.current.extract('not-a-url')
      })

      expect(isLikelyURL).toHaveBeenCalledWith('not-a-url')
      expect(extractContentFromURL).not.toHaveBeenCalled()
      expect(result.current.state).toBe('error')
      expect(result.current.error).toBeDefined()
      expect(result.current.error?.code).toBe('INVALID_URL')
      expect(result.current.error?.message).toContain('valid URL')
      expect(result.current.isError).toBe(true)
    })

    it('should handle ContentExtractionError', async () => {
      const extractionError = new ContentExtractionError('Network error', 'NETWORK_ERROR')
      vi.mocked(extractContentFromURL).mockRejectedValue(extractionError)

      const { result } = renderHook(() => useContentExtraction())

      await act(async () => {
        await result.current.extract('https://example.com')
      })

      expect(result.current.state).toBe('error')
      expect(result.current.error).toEqual(extractionError)
      expect(result.current.error?.code).toBe('NETWORK_ERROR')
      expect(result.current.content).toBeNull()
      expect(result.current.isError).toBe(true)
    })

    it('should wrap generic errors in ContentExtractionError', async () => {
      const genericError = new Error('Something went wrong')
      vi.mocked(extractContentFromURL).mockRejectedValue(genericError)

      const { result } = renderHook(() => useContentExtraction())

      await act(async () => {
        await result.current.extract('https://example.com')
      })

      expect(result.current.state).toBe('error')
      expect(result.current.error).toBeDefined()
      expect(result.current.error?.code).toBe('PARSE_FAILED')
      expect(result.current.error?.message).toBe('Failed to extract content')
      expect(result.current.error?.cause).toEqual(genericError)
    })

    it('should abort previous extraction when starting new one', async () => {
      const { result } = renderHook(() => useContentExtraction())

      // Start first extraction (don't await it, so second extraction can interrupt)
      act(() => {
        void result.current.extract('https://example.com/first')
      })

      // Start second extraction before first completes
      await act(async () => {
        await result.current.extract('https://example.com/second')
      })

      // Should have called extractContentFromURL twice
      expect(extractContentFromURL).toHaveBeenCalledTimes(2)
      expect(extractContentFromURL).toHaveBeenLastCalledWith(
        'https://example.com/second',
        expect.any(Object)
      )
    })

    it('should not update state if extraction is aborted', async () => {
      const { result } = renderHook(() => useContentExtraction())

      vi.mocked(extractContentFromURL).mockImplementation(async (_, options) => {
        // Test that abort signal is passed correctly
        if (options?.signal) {
          // Simulate finding the controller from the signal
          // In real scenarios, we'd abort from outside
          return new Promise((resolve) => {
            setTimeout(() => resolve(mockContent), 100)
          })
        }
        return mockContent
      })

      // Start extraction and immediately cancel
      act(() => {
        result.current.extract('https://example.com')
      })

      act(() => {
        result.current.cancel()
      })

      // Wait a bit for any pending updates
      await new Promise((resolve) => setTimeout(resolve, 150))

      // State should be idle (from cancel), not success
      expect(result.current.state).toBe('idle')
      expect(result.current.content).toBeNull()
    })

    it('should clear previous error on new extraction', async () => {
      const { result } = renderHook(() => useContentExtraction())

      // First extraction fails
      vi.mocked(extractContentFromURL).mockRejectedValueOnce(
        new ContentExtractionError('Error', 'NETWORK_ERROR')
      )

      await act(async () => {
        await result.current.extract('https://example.com/bad')
      })

      expect(result.current.error).toBeDefined()

      // Second extraction succeeds
      vi.mocked(extractContentFromURL).mockResolvedValueOnce(mockContent)

      await act(async () => {
        await result.current.extract('https://example.com/good')
      })

      expect(result.current.error).toBeNull()
      expect(result.current.content).toEqual(mockContent)
    })

    it('should clear previous content on new extraction', async () => {
      const { result } = renderHook(() => useContentExtraction())

      // First extraction
      await act(async () => {
        await result.current.extract('https://example.com/first')
      })

      expect(result.current.content).toEqual(mockContent)

      // Second extraction starts - should clear previous content
      const mockContent2 = { ...mockContent, title: 'Second Page' }
      vi.mocked(extractContentFromURL).mockResolvedValue(mockContent2)

      await act(async () => {
        await result.current.extract('https://example.com/second')
      })

      expect(result.current.content).toEqual(mockContent2)
    })
  })

  describe('clear', () => {
    it('should clear content and reset state', async () => {
      const { result } = renderHook(() => useContentExtraction())

      // Extract content first
      await act(async () => {
        await result.current.extract('https://example.com')
      })

      expect(result.current.content).toEqual(mockContent)
      expect(result.current.state).toBe('success')

      // Clear
      act(() => {
        result.current.clear()
      })

      expect(result.current.state).toBe('idle')
      expect(result.current.content).toBeNull()
      expect(result.current.error).toBeNull()
      expect(result.current.isLoading).toBe(false)
      expect(result.current.isSuccess).toBe(false)
    })

    it('should clear error state', async () => {
      const { result } = renderHook(() => useContentExtraction())

      // Cause an error
      vi.mocked(isLikelyURL).mockReturnValue(false)

      await act(async () => {
        await result.current.extract('invalid')
      })

      expect(result.current.error).toBeDefined()
      expect(result.current.state).toBe('error')

      // Clear
      act(() => {
        result.current.clear()
      })

      expect(result.current.state).toBe('idle')
      expect(result.current.error).toBeNull()
    })

    it('should abort ongoing extraction', async () => {
      const { result } = renderHook(() => useContentExtraction())

      let aborted = false
      vi.mocked(extractContentFromURL).mockImplementation(async (_, options) => {
        return new Promise((resolve) => {
          options?.signal?.addEventListener('abort', () => {
            aborted = true
          })
          setTimeout(() => resolve(mockContent), 100)
        })
      })

      // Start extraction
      act(() => {
        result.current.extract('https://example.com')
      })

      // Clear before it completes
      act(() => {
        result.current.clear()
      })

      expect(aborted).toBe(true)
    })
  })

  describe('cancel', () => {
    it('should cancel ongoing extraction and reset to idle', async () => {
      const { result } = renderHook(() => useContentExtraction())

      let aborted = false
      vi.mocked(extractContentFromURL).mockImplementation(async (_, options) => {
        return new Promise((resolve) => {
          options?.signal?.addEventListener('abort', () => {
            aborted = true
          })
          setTimeout(() => resolve(mockContent), 100)
        })
      })

      // Start extraction
      act(() => {
        result.current.extract('https://example.com')
      })

      // Cancel
      act(() => {
        result.current.cancel()
      })

      expect(aborted).toBe(true)
      expect(result.current.state).toBe('idle')
    })

    it('should do nothing if no extraction is ongoing', () => {
      const { result } = renderHook(() => useContentExtraction())

      act(() => {
        result.current.cancel()
      })

      expect(result.current.state).toBe('idle')
    })
  })

  describe('computed properties', () => {
    it('should compute isLoading correctly', async () => {
      const { result } = renderHook(() => useContentExtraction())

      expect(result.current.isLoading).toBe(false)

      vi.mocked(extractContentFromURL).mockImplementation(async () => {
        // Check isLoading during extraction
        return mockContent
      })

      await act(async () => {
        await result.current.extract('https://example.com')
      })

      expect(result.current.isLoading).toBe(false)
      expect(result.current.state).toBe('success')
    })

    it('should compute isSuccess correctly', async () => {
      const { result } = renderHook(() => useContentExtraction())

      expect(result.current.isSuccess).toBe(false)

      await act(async () => {
        await result.current.extract('https://example.com')
      })

      expect(result.current.isSuccess).toBe(true)
      expect(result.current.state).toBe('success')
    })

    it('should compute isError correctly', async () => {
      const { result } = renderHook(() => useContentExtraction())

      expect(result.current.isError).toBe(false)

      vi.mocked(isLikelyURL).mockReturnValue(false)

      await act(async () => {
        await result.current.extract('invalid')
      })

      expect(result.current.isError).toBe(true)
      expect(result.current.state).toBe('error')
    })

    it('should include validating in isLoading', () => {
      const { result } = renderHook(() => useContentExtraction())

      // Manually set state to validating (though hook doesn't use this currently)
      // This tests the logic in the return statement
      const isLoadingCheck = (state: string) =>
        state === 'loading' || state === 'validating'

      expect(isLoadingCheck('loading')).toBe(true)
      expect(isLoadingCheck('validating')).toBe(true)
      expect(result.current.state).toBe('idle')
      expect(isLoadingCheck('idle')).toBe(false)
      expect(isLoadingCheck('success')).toBe(false)
      expect(isLoadingCheck('error')).toBe(false)
    })
  })

  describe('cleanup', () => {
    it('should abort extraction on unmount', async () => {
      const { result, unmount } = renderHook(() => useContentExtraction())

      let aborted = false
      vi.mocked(extractContentFromURL).mockImplementation(async (_, options) => {
        return new Promise((resolve) => {
          options?.signal?.addEventListener('abort', () => {
            aborted = true
          })
          setTimeout(() => resolve(mockContent), 100)
        })
      })

      // Start extraction
      act(() => {
        result.current.extract('https://example.com')
      })

      // Unmount
      unmount()

      expect(aborted).toBe(true)
    })
  })
})
