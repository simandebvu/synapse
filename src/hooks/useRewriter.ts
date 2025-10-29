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
import type { OperationProgress, StreamingProgress } from '@/lib/chrome-ai/types/progress'
import { createOperationProgress } from '@/lib/chrome-ai/utils/progressCalculator'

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

  /** Current operation progress (for detailed tracking) */
  operationProgress: OperationProgress | null

  /** Streaming progress (for streaming operations) */
  streamingProgress: StreamingProgress | null
}

export interface RewriteWithProgressOptions extends AIRewriteOptions {
  /** Callback for detailed progress updates */
  onProgress?: (progress: OperationProgress, error?: Error) => void
}

export interface RewriteStreamWithProgressOptions extends AIRewriteOptions {
  /** Callback for streaming progress updates */
  onStreamingProgress?: (progress: StreamingProgress) => void
}

export interface UseRewriterActions {
  /** Initialize the rewriter with options */
  initialize: (options?: AIRewriterCreateOptions) => Promise<void>

  /**
   * Rewrite text without streaming
   * @param input - Text to rewrite
   * @param options - Rewrite options (supports onProgress callback)
   */
  rewrite: (input: string, options?: RewriteWithProgressOptions) => Promise<string>

  /**
   * Rewrite text with streaming, calling callback with each chunk
   * @param input - Text to rewrite
   * @param onChunk - Callback for each chunk
   * @param options - Rewrite options (supports onStreamingProgress callback)
   */
  rewriteStream: (
    input: string,
    onChunk: (chunk: string) => void,
    options?: RewriteStreamWithProgressOptions
  ) => Promise<void>

  /** Destroy the current rewriter instance */
  destroy: () => void

  /** Clear the current error */
  clearError: () => void

  /** Clear progress state */
  clearProgress: () => void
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
    operationProgress: null,
    streamingProgress: null,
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
    async (input: string, options?: RewriteWithProgressOptions): Promise<string> => {
      if (!rewriterRef.current) {
        throw new Error('Rewriter not initialized. Call initialize() first.')
      }

      const startTime = Date.now()
      const { onProgress, ...rewriteOptions } = options || {}

      // Initial progress
      const initialProgress = createOperationProgress('initializing', 0, 1, 'Preparing to rewrite text...')
      setState((prev) => ({
        ...prev,
        isRewriting: true,
        error: null,
        operationProgress: initialProgress,
      }))
      onProgress?.(initialProgress)

      try {
        // Processing progress
        const processingProgress = createOperationProgress('processing', 1, 1, 'Rewriting text...', {
          startTime,
          inputLength: input.length,
        })
        setState((prev) => ({ ...prev, operationProgress: processingProgress }))
        onProgress?.(processingProgress)

        const result = await rewriteText(rewriterRef.current, input, rewriteOptions)

        // Complete progress
        const completeProgress = createOperationProgress('complete', 1, 1, 'Rewrite complete', {
          startTime,
          endTime: Date.now(),
          inputLength: input.length,
          outputLength: result.length,
        })
        setState((prev) => ({
          ...prev,
          isRewriting: false,
          operationProgress: completeProgress,
        }))
        onProgress?.(completeProgress)

        // Clear progress after a delay
        setTimeout(() => {
          setState((prev) => ({ ...prev, operationProgress: null }))
        }, 1000)

        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isRewriting: false,
          operationProgress: null,
          error: error instanceof Error ? error : new Error('Failed to rewrite text'),
        }))
        const failedProgress = createOperationProgress('complete', 0, 1, 'Rewrite failed')
        onProgress?.(failedProgress, error as Error)
        throw error
      }
    },
    []
  )

  const rewriteStream = useCallback(
    async (
      input: string,
      onChunk: (chunk: string) => void,
      options?: RewriteStreamWithProgressOptions
    ): Promise<void> => {
      if (!rewriterRef.current) {
        throw new Error('Rewriter not initialized. Call initialize() first.')
      }

      const startTime = Date.now()
      const { onStreamingProgress, ...rewriteOptions } = options || {}

      setState((prev) => ({
        ...prev,
        isRewriting: true,
        error: null,
        streamingProgress: {
          bytesReceived: 0,
          chunksReceived: 0,
          isComplete: false,
        },
      }))

      try {
        const stream = rewriteTextStreaming(rewriterRef.current, input, rewriteOptions)
        let bytesReceived = 0
        let chunksReceived = 0
        let accumulatedText = ''

        for await (const chunk of stream) {
          bytesReceived += chunk.length
          chunksReceived += 1
          accumulatedText += chunk

          // Update streaming progress
          const progress: StreamingProgress = {
            bytesReceived,
            chunksReceived,
            isComplete: false,
            partialContent: accumulatedText,
            // Calculate streaming rate
            streamingRate: Math.round(bytesReceived / ((Date.now() - startTime) / 1000)),
          }

          setState((prev) => ({ ...prev, streamingProgress: progress }))
          onStreamingProgress?.(progress)

          onChunk(chunk)
        }

        // Mark as complete
        const finalProgress: StreamingProgress = {
          bytesReceived,
          chunksReceived,
          isComplete: true,
          partialContent: accumulatedText,
          streamingRate: Math.round(bytesReceived / ((Date.now() - startTime) / 1000)),
        }

        setState((prev) => ({
          ...prev,
          isRewriting: false,
          streamingProgress: finalProgress,
        }))
        onStreamingProgress?.(finalProgress)

        // Clear streaming progress after a delay
        setTimeout(() => {
          setState((prev) => ({ ...prev, streamingProgress: null }))
        }, 1000)
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isRewriting: false,
          streamingProgress: null,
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

  const clearProgress = useCallback(() => {
    setState((prev) => ({
      ...prev,
      operationProgress: null,
      streamingProgress: null,
    }))
  }, [])

  return {
    ...state,
    initialize,
    rewrite,
    rewriteStream,
    destroy,
    clearError,
    clearProgress,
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
