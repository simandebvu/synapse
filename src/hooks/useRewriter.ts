import { useCallback, useEffect, useRef, useState } from 'react'
import {
  checkRewriterAvailability,
  createRewriter,
  destroyRewriter,
  rewriteText,
  rewriteTextStreaming,
} from '@/lib/chrome-ai/rewriter'
import type {
  AICapabilityAvailability,
  AIRewriter,
  AIRewriterCreateOptions,
  AIRewriteOptions,
} from '@/lib/chrome-ai/types'

export interface UseRewriterState {
  /** Current availability status of the Rewriter API */
  availability: AICapabilityAvailability | null

  /** Whether the rewriter is being initialized */
  isInitializing: boolean

  /** Whether a rewrite operation is in progress */
  isRewriting: boolean

  /** Whether the API is ready to use (available) */
  isReady: boolean

  /** Error from the last operation, if any */
  error: Error | null

  /** Download progress for model (when availability is 'downloadable') */
  downloadProgress: { loaded: number; total: number } | null
}

export interface UseRewriterActions {
  /** Initialize the rewriter with options */
  initialize: (options?: AIRewriterCreateOptions) => Promise<void>

  /** Rewrite text without streaming */
  rewrite: (input: string, options?: AIRewriteOptions) => Promise<string>

  /** Rewrite text with streaming, calling callback with each chunk */
  rewriteStream: (
    input: string,
    onChunk: (chunk: string) => void,
    options?: AIRewriteOptions
  ) => Promise<void>

  /** Destroy the current rewriter instance */
  destroy: () => void

  /** Clear the current error */
  clearError: () => void
}

export type UseRewriterReturn = UseRewriterState & UseRewriterActions

/**
 * React hook for using the Chrome Rewriter API
 *
 * @param autoInitialize - Whether to automatically initialize the rewriter on mount
 * @param createOptions - Default options for creating the rewriter
 * @returns State and actions for using the rewriter
 *
 * @example
 * ```tsx
 * const { isReady, rewrite, rewriteStream } = useRewriter(true, {
 *   tone: 'more-casual',
 *   length: 'shorter'
 * })
 *
 * // Non-streaming
 * const result = await rewrite('Complex text here')
 *
 * // Streaming
 * await rewriteStream('Complex text', (chunk) => {
 *   console.log(chunk)
 * })
 * ```
 */
export const useRewriter = (
  autoInitialize = false,
  createOptions?: AIRewriterCreateOptions
): UseRewriterReturn => {
  const [state, setState] = useState<UseRewriterState>({
    availability: null,
    isInitializing: false,
    isRewriting: false,
    isReady: false,
    error: null,
    downloadProgress: null,
  })

  const rewriterRef = useRef<AIRewriter | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Check availability on mount
  useEffect(() => {
    const checkAvailability = async () => {
      try {
        const availability = await checkRewriterAvailability()
        setState((prev) => ({
          ...prev,
          availability,
          isReady: availability === 'available', // Changed from 'readily' to 'available'
        }))
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error : new Error('Failed to check availability'),
        }))
      }
    }

    checkAvailability()
  }, [])

  // Auto-initialize if requested
  useEffect(() => {
    if (autoInitialize && state.availability === 'available' && !rewriterRef.current) { // Changed from 'readily' to 'available'
      initialize(createOptions).catch((error) => {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error : new Error('Auto-initialization failed'),
        }))
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoInitialize, state.availability])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (rewriterRef.current) {
        destroyRewriter(rewriterRef.current)
        rewriterRef.current = null
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
    }
  }, [])

  const initialize = useCallback(
    async (options?: AIRewriterCreateOptions) => {
      // Clean up existing rewriter
      if (rewriterRef.current) {
        destroyRewriter(rewriterRef.current)
        rewriterRef.current = null
      }

      setState((prev) => ({
        ...prev,
        isInitializing: true,
        error: null,
        downloadProgress: null,
      }))

      const abortController = new AbortController()
      abortControllerRef.current = abortController

      try {
        const mergedOptions: AIRewriterCreateOptions = {
          ...options,
          language: options?.language || 'en', // Always provide a language (default to English)
          signal: abortController.signal,
          monitor: (progress) => {
            setState((prev) => ({
              ...prev,
              downloadProgress: progress,
            }))
            options?.monitor?.(progress)
          },
        }

        const rewriter = await createRewriter(mergedOptions)
        rewriterRef.current = rewriter

        setState((prev) => ({
          ...prev,
          isInitializing: false,
          isReady: true,
          downloadProgress: null,
        }))
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isInitializing: false,
          isReady: false,
          error: error instanceof Error ? error : new Error('Failed to initialize rewriter'),
          downloadProgress: null,
        }))
        throw error
      } finally {
        abortControllerRef.current = null
      }
    },
    []
  )

  const rewrite = useCallback(
    async (input: string, options?: AIRewriteOptions): Promise<string> => {
      if (!rewriterRef.current) {
        throw new Error('Rewriter not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isRewriting: true, error: null }))

      try {
        const result = await rewriteText(rewriterRef.current, input, options)
        setState((prev) => ({ ...prev, isRewriting: false }))
        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isRewriting: false,
          error: error instanceof Error ? error : new Error('Failed to rewrite text'),
        }))
        throw error
      }
    },
    []
  )

  const rewriteStream = useCallback(
    async (
      input: string,
      onChunk: (chunk: string) => void,
      options?: AIRewriteOptions
    ): Promise<void> => {
      if (!rewriterRef.current) {
        throw new Error('Rewriter not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isRewriting: true, error: null }))

      try {
        const stream = rewriteTextStreaming(rewriterRef.current, input, options)

        for await (const chunk of stream) {
          onChunk(chunk)
        }

        setState((prev) => ({ ...prev, isRewriting: false }))
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isRewriting: false,
          error: error instanceof Error ? error : new Error('Failed to stream rewrite'),
        }))
        throw error
      }
    },
    []
  )

  const destroy = useCallback(() => {
    if (rewriterRef.current) {
      destroyRewriter(rewriterRef.current)
      rewriterRef.current = null
    }
    setState((prev) => ({
      ...prev,
      isReady: false,
      isRewriting: false,
    }))
  }, [])

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
  }, [])

  return {
    ...state,
    initialize,
    rewrite,
    rewriteStream,
    destroy,
    clearError,
  }
}

/**
 * Simplified hook for one-off rewriting without managing a persistent instance
 * Creates, uses, and destroys a rewriter for each operation
 *
 * @example
 * ```tsx
 * const { rewrite, isRewriting } = useSimpleRewriter()
 *
 * const handleRewrite = async () => {
 *   const result = await rewrite('Text to rewrite', {
 *     tone: 'more-formal',
 *     length: 'shorter'
 *   })
 * }
 * ```
 */
export const useSimpleRewriter = () => {
  const [isRewriting, setIsRewriting] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const rewrite = useCallback(
    async (
      input: string,
      createOptions?: AIRewriterCreateOptions,
      rewriteOptions?: AIRewriteOptions
    ): Promise<string> => {
      setIsRewriting(true)
      setError(null)

      let rewriter: AIRewriter | null = null

      try {
        // Ensure language is always set (default to English)
        const mergedCreateOptions: AIRewriterCreateOptions = {
          ...createOptions,
          language: createOptions?.language || 'en',
        }
        rewriter = await createRewriter(mergedCreateOptions)
        const result = await rewriteText(rewriter, input, rewriteOptions)
        setIsRewriting(false)
        return result
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to rewrite text')
        setError(error)
        setIsRewriting(false)
        throw error
      } finally {
        if (rewriter) {
          destroyRewriter(rewriter)
        }
      }
    },
    []
  )

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    rewrite,
    isRewriting,
    error,
    clearError,
  }
}
