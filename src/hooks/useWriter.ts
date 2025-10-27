import { useCallback, useEffect, useRef, useState } from 'react'
import {
  checkWriterAvailability,
  createWriter,
  destroyWriter,
  writeText,
  writeTextStreaming,
} from '@/lib/chrome-ai/writer'
import type {
  AICapabilityAvailability,
  AIWriter,
  AIWriterCreateOptions,
  AIWriteOptions,
} from '@/lib/chrome-ai/types'

export interface UseWriterState {
  /** Current availability status of the Writer API */
  availability: AICapabilityAvailability | null

  /** Whether the writer is being initialized */
  isInitializing: boolean

  /** Whether a write operation is in progress */
  isWriting: boolean

  /** Whether the API is ready to use (available) */
  isReady: boolean

  /** Error from the last operation, if any */
  error: Error | null

  /** Download progress for model (when availability is 'downloadable') */
  downloadProgress: { loaded: number; total: number } | null
}

export interface UseWriterActions {
  /** Initialize the writer with options */
  initialize: (options?: AIWriterCreateOptions) => Promise<void>

  /** Generate text without streaming */
  write: (input: string, options?: AIWriteOptions) => Promise<string>

  /** Generate text with streaming, calling callback with each chunk */
  writeStream: (
    input: string,
    onChunk: (chunk: string) => void,
    options?: AIWriteOptions
  ) => Promise<void>

  /** Destroy the current writer instance */
  destroy: () => void

  /** Clear the current error */
  clearError: () => void
}

export type UseWriterReturn = UseWriterState & UseWriterActions

/**
 * React hook for using the Chrome Writer API
 *
 * @param autoInitialize - Whether to automatically initialize the writer on mount
 * @param createOptions - Default options for creating the writer
 * @returns State and actions for using the writer
 *
 * @example
 * ```tsx
 * const { isReady, write, writeStream } = useWriter(true, {
 *   tone: 'neutral',
 *   length: 'medium'
 * })
 *
 * // Non-streaming
 * const result = await write('Brief outline for blog post')
 *
 * // Streaming
 * await writeStream('Expand this intro', (chunk) => {
 *   console.log(chunk)
 * })
 * ```
 */
export const useWriter = (
  autoInitialize = false,
  createOptions?: AIWriterCreateOptions
): UseWriterReturn => {
  const [state, setState] = useState<UseWriterState>({
    availability: null,
    isInitializing: false,
    isWriting: false,
    isReady: false,
    error: null,
    downloadProgress: null,
  })

  const writerRef = useRef<AIWriter | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Check availability on mount
  useEffect(() => {
    const checkAvailability = async () => {
      try {
        const availability = await checkWriterAvailability()
        setState((prev) => ({
          ...prev,
          availability,
          isReady: availability === 'available',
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
    if (autoInitialize && state.availability === 'available' && !writerRef.current) {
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
      if (writerRef.current) {
        destroyWriter(writerRef.current)
        writerRef.current = null
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
    }
  }, [])

  const initialize = useCallback(
    async (options?: AIWriterCreateOptions) => {
      // Clean up existing writer
      if (writerRef.current) {
        destroyWriter(writerRef.current)
        writerRef.current = null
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
        const mergedOptions: AIWriterCreateOptions = {
          ...options,
          signal: abortController.signal,
          monitor: (progress) => {
            setState((prev) => ({
              ...prev,
              downloadProgress: progress,
            }))
            options?.monitor?.(progress)
          },
        }

        const writer = await createWriter(mergedOptions)
        writerRef.current = writer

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
          error: error instanceof Error ? error : new Error('Failed to initialize writer'),
          downloadProgress: null,
        }))
        throw error
      } finally {
        abortControllerRef.current = null
      }
    },
    []
  )

  const write = useCallback(
    async (input: string, options?: AIWriteOptions): Promise<string> => {
      if (!writerRef.current) {
        throw new Error('Writer not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isWriting: true, error: null }))

      try {
        const result = await writeText(writerRef.current, input, options)
        setState((prev) => ({ ...prev, isWriting: false }))
        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isWriting: false,
          error: error instanceof Error ? error : new Error('Failed to write text'),
        }))
        throw error
      }
    },
    []
  )

  const writeStream = useCallback(
    async (
      input: string,
      onChunk: (chunk: string) => void,
      options?: AIWriteOptions
    ): Promise<void> => {
      if (!writerRef.current) {
        throw new Error('Writer not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isWriting: true, error: null }))

      try {
        const stream = writeTextStreaming(writerRef.current, input, options)

        for await (const chunk of stream) {
          onChunk(chunk)
        }

        setState((prev) => ({ ...prev, isWriting: false }))
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isWriting: false,
          error: error instanceof Error ? error : new Error('Failed to stream write'),
        }))
        throw error
      }
    },
    []
  )

  const destroy = useCallback(() => {
    if (writerRef.current) {
      destroyWriter(writerRef.current)
      writerRef.current = null
    }
    setState((prev) => ({
      ...prev,
      isReady: false,
      isWriting: false,
    }))
  }, [])

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
  }, [])

  return {
    ...state,
    initialize,
    write,
    writeStream,
    destroy,
    clearError,
  }
}
