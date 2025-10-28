/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

// Mock the rewriter module
vi.mock('@/lib/chrome-ai/rewriter', () => ({
  checkRewriterAvailability: vi.fn(),
  createRewriter: vi.fn(),
  destroyRewriter: vi.fn(),
  rewriteText: vi.fn(),
  rewriteTextStreaming: vi.fn(),
}))

import { useRewriter, useSimpleRewriter } from './useRewriter'
import {
  checkRewriterAvailability,
  createRewriter,
  destroyRewriter,
  rewriteText,
  rewriteTextStreaming,
} from '@/lib/chrome-ai/rewriter'
import type { AIRewriter } from '@/lib/chrome-ai/types'

describe('useRewriter', () => {
  let mockRewriter: AIRewriter

  beforeEach(() => {
    mockRewriter = {
      rewrite: vi.fn(),
      rewriteStreaming: vi.fn(),
    } as unknown as AIRewriter

    vi.mocked(checkRewriterAvailability).mockResolvedValue('available')
    vi.mocked(createRewriter).mockResolvedValue(mockRewriter)
    vi.mocked(rewriteText).mockResolvedValue('Rewritten text')
    vi.mocked(rewriteTextStreaming).mockImplementation(async function* () {
      yield 'Rewritten '
      yield 'text'
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('initialization', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useRewriter())

      expect(result.current.availability).toBeNull()
      expect(result.current.isInitializing).toBe(false)
      expect(result.current.isRewriting).toBe(false)
      expect(result.current.isReady).toBe(false)
      expect(result.current.error).toBeNull()
      expect(result.current.downloadProgress).toBeNull()
    })

    it('should check availability on mount', async () => {
      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      expect(checkRewriterAvailability).toHaveBeenCalledTimes(1)
      expect(result.current.isReady).toBe(true)
    })

    it('should set isReady to false when not available', async () => {
      vi.mocked(checkRewriterAvailability).mockResolvedValue('no')

      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('no')
      })

      expect(result.current.isReady).toBe(false)
    })

    it('should handle availability check errors', async () => {
      const error = new Error('Availability check failed')
      vi.mocked(checkRewriterAvailability).mockRejectedValue(error)

      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.error).toBeDefined()
        expect(result.current.error?.message).toBe('Availability check failed')
      })
    })

    it('should auto-initialize when autoInitialize is true and available', async () => {
      const { result } = renderHook(() =>
        useRewriter(true, { tone: 'more-formal' })
      )

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await waitFor(() => {
        expect(createRewriter).toHaveBeenCalled()
      })

      expect(createRewriter).toHaveBeenCalledWith(
        expect.objectContaining({
          tone: 'more-formal',
          language: 'en',
        })
      )
    })

    it('should not auto-initialize when autoInitialize is false', async () => {
      const { result } = renderHook(() => useRewriter(false))

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      expect(createRewriter).not.toHaveBeenCalled()
    })

    it('should not auto-initialize when not available', async () => {
      vi.mocked(checkRewriterAvailability).mockResolvedValue('no')

      const { result } = renderHook(() => useRewriter(true))

      await waitFor(() => {
        expect(result.current.availability).toBe('no')
      })

      expect(createRewriter).not.toHaveBeenCalled()
    })

    it('should handle auto-initialization errors', async () => {
      const error = new Error('Init failed')
      vi.mocked(createRewriter).mockRejectedValue(error)

      const { result } = renderHook(() => useRewriter(true))

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await waitFor(() => {
        expect(result.current.error).toBeDefined()
      })

      // Hook stores the error as-is if it's already an Error
      expect(result.current.error?.message).toBe('Init failed')
    })
  })

  describe('initialize', () => {
    it('should initialize rewriter with default options', async () => {
      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      expect(createRewriter).toHaveBeenCalledWith(
        expect.objectContaining({
          language: 'en',
          signal: expect.any(AbortSignal),
          monitor: expect.any(Function),
        })
      )
      expect(result.current.isReady).toBe(true)
      expect(result.current.isInitializing).toBe(false)
    })

    it('should initialize with custom options', async () => {
      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize({
          tone: 'more-casual',
          length: 'shorter',
        })
      })

      expect(createRewriter).toHaveBeenCalledWith(
        expect.objectContaining({
          tone: 'more-casual',
          length: 'shorter',
          language: 'en',
        })
      )
    })

    it('should set isInitializing to false after initialization', async () => {
      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      // After initialization completes, isInitializing should be false
      expect(result.current.isInitializing).toBe(false)
      expect(result.current.isReady).toBe(true)
    })

    it('should track download progress', async () => {
      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      vi.mocked(createRewriter).mockImplementation(async (options) => {
        options?.monitor?.({ loaded: 50, total: 100 })
        return mockRewriter
      })

      await act(async () => {
        await result.current.initialize()
      })

      // Progress is cleared after initialization completes
      expect(result.current.downloadProgress).toBeNull()
    })

    it('should call custom monitor callback', async () => {
      const { result } = renderHook(() => useRewriter())
      const customMonitor = vi.fn()

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      vi.mocked(createRewriter).mockImplementation(async (options) => {
        options?.monitor?.({ loaded: 50, total: 100 })
        return mockRewriter
      })

      await act(async () => {
        await result.current.initialize({ monitor: customMonitor })
      })

      expect(customMonitor).toHaveBeenCalledWith({ loaded: 50, total: 100 })
    })

    it('should destroy existing rewriter before reinitializing', async () => {
      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      const firstRewriter = mockRewriter
      const secondRewriter = { rewrite: vi.fn() } as unknown as AIRewriter
      vi.mocked(createRewriter).mockResolvedValue(secondRewriter)

      await act(async () => {
        await result.current.initialize()
      })

      expect(destroyRewriter).toHaveBeenCalledWith(firstRewriter)
    })

    it('should handle initialization errors', async () => {
      const { result } = renderHook(() => useRewriter())
      const error = new Error('Init failed')

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      vi.mocked(createRewriter).mockRejectedValue(error)

      await act(async () => {
        await expect(result.current.initialize()).rejects.toThrow('Init failed')
      })

      expect(result.current.isInitializing).toBe(false)
      expect(result.current.isReady).toBe(false)
      // Hook stores the error as-is if it's already an Error
      expect(result.current.error?.message).toBe('Init failed')
    })
  })

  describe('rewrite', () => {
    it('should throw error when not initialized', async () => {
      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await expect(result.current.rewrite('Test text')).rejects.toThrow(
          'Rewriter not initialized'
        )
      })
    })

    it('should rewrite text successfully', async () => {
      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      let rewriteResult: string = ''
      await act(async () => {
        rewriteResult = await result.current.rewrite('Original text')
      })

      expect(rewriteText).toHaveBeenCalledWith(mockRewriter, 'Original text', undefined)
      expect(rewriteResult).toBe('Rewritten text')
    })

    it('should rewrite with options', async () => {
      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      await act(async () => {
        await result.current.rewrite('Text', { context: 'Email' })
      })

      expect(rewriteText).toHaveBeenCalledWith(mockRewriter, 'Text', { context: 'Email' })
    })

    it('should set isRewriting to false after operation', async () => {
      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      await act(async () => {
        await result.current.rewrite('Text')
      })

      // After rewrite completes, isRewriting should be false
      expect(result.current.isRewriting).toBe(false)
    })

    it('should handle rewrite errors', async () => {
      const { result } = renderHook(() => useRewriter())
      const error = new Error('Rewrite failed')

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      vi.mocked(rewriteText).mockRejectedValue(error)

      await act(async () => {
        await expect(result.current.rewrite('Text')).rejects.toThrow('Rewrite failed')
      })

      expect(result.current.isRewriting).toBe(false)
      // Hook stores the error as-is if it's already an Error
      expect(result.current.error?.message).toBe('Rewrite failed')
    })
  })

  describe('rewriteStream', () => {
    it('should throw error when not initialized', async () => {
      const { result } = renderHook(() => useRewriter())
      const onChunk = vi.fn()

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await expect(result.current.rewriteStream('Test', onChunk)).rejects.toThrow(
          'Rewriter not initialized'
        )
      })
    })

    it('should stream rewrite chunks', async () => {
      const { result } = renderHook(() => useRewriter())
      const onChunk = vi.fn()

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      await act(async () => {
        await result.current.rewriteStream('Text', onChunk)
      })

      expect(onChunk).toHaveBeenCalledTimes(2)
      expect(onChunk).toHaveBeenNthCalledWith(1, 'Rewritten ')
      expect(onChunk).toHaveBeenNthCalledWith(2, 'text')
      expect(result.current.isRewriting).toBe(false)
    })

    it('should stream with options', async () => {
      const { result } = renderHook(() => useRewriter())
      const onChunk = vi.fn()

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      await act(async () => {
        await result.current.rewriteStream('Text', onChunk, { context: 'Blog' })
      })

      expect(rewriteTextStreaming).toHaveBeenCalledWith(mockRewriter, 'Text', { context: 'Blog' })
    })

    it('should handle streaming errors', async () => {
      const { result } = renderHook(() => useRewriter())
      const onChunk = vi.fn()
      const error = new Error('Stream failed')

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      vi.mocked(rewriteTextStreaming).mockImplementation(async function* () {
        yield 'Partial'
        throw error
      })

      await act(async () => {
        await expect(result.current.rewriteStream('Text', onChunk)).rejects.toThrow('Stream failed')
      })

      expect(result.current.isRewriting).toBe(false)
      // Hook stores the error as-is if it's already an Error
      expect(result.current.error?.message).toBe('Stream failed')
    })
  })

  describe('destroy', () => {
    it('should destroy rewriter and reset state', async () => {
      const { result } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      expect(result.current.isReady).toBe(true)

      act(() => {
        result.current.destroy()
      })

      expect(destroyRewriter).toHaveBeenCalledWith(mockRewriter)
      expect(result.current.isReady).toBe(false)
      expect(result.current.isRewriting).toBe(false)
    })

    it('should not error when destroying without initialization', () => {
      const { result } = renderHook(() => useRewriter())

      act(() => {
        result.current.destroy()
      })

      expect(destroyRewriter).not.toHaveBeenCalled()
    })
  })

  describe('clearError', () => {
    it('should clear error', async () => {
      const { result } = renderHook(() => useRewriter())
      const error = new Error('Test error')

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      vi.mocked(createRewriter).mockRejectedValue(error)

      await act(async () => {
        await expect(result.current.initialize()).rejects.toThrow()
      })

      expect(result.current.error).toBeDefined()

      act(() => {
        result.current.clearError()
      })

      expect(result.current.error).toBeNull()
    })
  })

  describe('cleanup', () => {
    it('should cleanup on unmount', async () => {
      const { result, unmount } = renderHook(() => useRewriter())

      await waitFor(() => {
        expect(result.current.availability).toBe('available')
      })

      await act(async () => {
        await result.current.initialize()
      })

      unmount()

      expect(destroyRewriter).toHaveBeenCalledWith(mockRewriter)
    })

    it('should abort pending operations on unmount', async () => {
      const { unmount } = renderHook(() => useRewriter())

      // Create a pending initialization
      vi.mocked(createRewriter).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(mockRewriter), 1000))
      )

      unmount()

      // Should not throw
      expect(destroyRewriter).toHaveBeenCalledTimes(0)
    })
  })
})

describe('useSimpleRewriter', () => {
  let mockRewriter: AIRewriter

  beforeEach(() => {
    mockRewriter = {
      rewrite: vi.fn(),
      rewriteStreaming: vi.fn(),
    } as unknown as AIRewriter

    vi.mocked(createRewriter).mockResolvedValue(mockRewriter)
    vi.mocked(rewriteText).mockResolvedValue('Rewritten text')
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('initialization', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useSimpleRewriter())

      expect(result.current.isRewriting).toBe(false)
      expect(result.current.error).toBeNull()
    })
  })

  describe('rewrite', () => {
    it('should rewrite text successfully', async () => {
      const { result } = renderHook(() => useSimpleRewriter())

      let rewriteResult: string = ''
      await act(async () => {
        rewriteResult = await result.current.rewrite('Original text')
      })

      expect(createRewriter).toHaveBeenCalledWith(
        expect.objectContaining({
          language: 'en',
        })
      )
      expect(rewriteText).toHaveBeenCalledWith(mockRewriter, 'Original text', undefined)
      expect(destroyRewriter).toHaveBeenCalledWith(mockRewriter)
      expect(rewriteResult).toBe('Rewritten text')
      expect(result.current.isRewriting).toBe(false)
    })

    it('should rewrite with create and rewrite options', async () => {
      const { result } = renderHook(() => useSimpleRewriter())

      await act(async () => {
        await result.current.rewrite(
          'Text',
          { tone: 'more-formal', language: 'es' },
          { context: 'Email' }
        )
      })

      expect(createRewriter).toHaveBeenCalledWith(
        expect.objectContaining({
          tone: 'more-formal',
          language: 'es',
        })
      )
      expect(rewriteText).toHaveBeenCalledWith(mockRewriter, 'Text', { context: 'Email' })
    })

    it('should set isRewriting to false after operation', async () => {
      const { result } = renderHook(() => useSimpleRewriter())

      await act(async () => {
        await result.current.rewrite('Text')
      })

      // After rewrite completes, isRewriting should be false
      expect(result.current.isRewriting).toBe(false)
    })

    it('should destroy rewriter even on success', async () => {
      const { result } = renderHook(() => useSimpleRewriter())

      await act(async () => {
        await result.current.rewrite('Text')
      })

      expect(destroyRewriter).toHaveBeenCalledWith(mockRewriter)
    })

    it('should handle rewrite errors', async () => {
      const { result } = renderHook(() => useSimpleRewriter())
      const error = new Error('Rewrite failed')

      vi.mocked(rewriteText).mockRejectedValue(error)

      await act(async () => {
        await expect(result.current.rewrite('Text')).rejects.toThrow('Rewrite failed')
      })

      expect(result.current.isRewriting).toBe(false)
      // Hook stores the error as-is if it's already an Error
      expect(result.current.error?.message).toBe('Rewrite failed')
    })

    it('should destroy rewriter even on error', async () => {
      const { result } = renderHook(() => useSimpleRewriter())

      vi.mocked(rewriteText).mockRejectedValue(new Error('Fail'))

      await act(async () => {
        await expect(result.current.rewrite('Text')).rejects.toThrow()
      })

      expect(destroyRewriter).toHaveBeenCalledWith(mockRewriter)
    })

    it('should handle creation errors', async () => {
      const { result } = renderHook(() => useSimpleRewriter())
      const error = new Error('Creation failed')

      vi.mocked(createRewriter).mockRejectedValue(error)

      await act(async () => {
        await expect(result.current.rewrite('Text')).rejects.toThrow('Creation failed')
      })

      // Hook stores the error as-is if it's already an Error
      expect(result.current.error?.message).toBe('Creation failed')
      expect(destroyRewriter).not.toHaveBeenCalled() // Not created, so not destroyed
    })
  })

  describe('clearError', () => {
    it('should clear error', async () => {
      const { result } = renderHook(() => useSimpleRewriter())

      vi.mocked(createRewriter).mockRejectedValue(new Error('Fail'))

      await act(async () => {
        await expect(result.current.rewrite('Text')).rejects.toThrow()
      })

      expect(result.current.error).toBeDefined()

      act(() => {
        result.current.clearError()
      })

      expect(result.current.error).toBeNull()
    })
  })
})
