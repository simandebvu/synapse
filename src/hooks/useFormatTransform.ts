import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FormatTransformService,
  type FormatTransformConfig,
  type TransformOptions,
} from '@/lib/chrome-ai/services/FormatTransformService'
import { checkPromptAvailability } from '@/lib/chrome-ai/prompt'
import type { AICapabilityAvailability, FormatType } from '@/lib/chrome-ai/types'

const REQUEST_DEBOUNCE_MS = 250

export interface UseFormatTransformState {
  /** Current availability status of the Prompt API */
  availability: AICapabilityAvailability | null

  /** Whether the service is being initialized */
  isInitializing: boolean

  /** Whether a transformation operation is in progress */
  isTransforming: boolean

  /** Whether the service is ready to use (available and initialized) */
  isReady: boolean

  /** Error from the last operation, if any */
  error: Error | null

  /** Download progress for model (when availability is 'downloadable') */
  downloadProgress: { loaded: number; total: number } | null

  /** Progress tracking for multi-format transformations */
  formatProgress: Map<FormatType, number>
}

export interface UseFormatTransformActions {
  /** Initialize the format transform service with options */
  initialize: (config?: FormatTransformConfig) => Promise<void>

  /** Transform content to a single format without streaming */
  transformToFormat: (
    content: string,
    format: FormatType,
    options?: TransformOptions
  ) => Promise<string>

  /** Transform content to a single format with streaming */
  transformToFormatStreaming: (
    content: string,
    format: FormatType,
    onChunk: (chunk: string) => void,
    options?: TransformOptions
  ) => Promise<void>

  /** Transform content to multiple formats sequentially without streaming */
  transformToMultipleFormats: (
    content: string,
    formats: FormatType[],
    options?: TransformOptions
  ) => Promise<Record<FormatType, string>>

  /**
   * Transform content to multiple formats with streaming
   * Calls onUpdate for each chunk and format completion
   */
  transformToMultipleFormatsStreaming: (
    content: string,
    formats: FormatType[],
    onUpdate: (format: FormatType, content: string, isComplete: boolean) => void,
    options?: TransformOptions
  ) => Promise<void>

  /** Destroy the current service instance */
  destroy: () => void

  /** Clear the current error */
  clearError: () => void
}

export type UseFormatTransformReturn = UseFormatTransformState & UseFormatTransformActions

/**
 * React hook for using the FormatTransformService
 *
 * @param autoInitialize - Whether to automatically initialize the service on mount
 * @param config - Default configuration for the service
 * @returns State and actions for format transformation
 *
 * @example
 * ```tsx
 * const { isReady, transformToFormat, transformToMultipleFormats } = useFormatTransform(true, {
 *   readingLevel: 'middle-school'
 * })
 *
 * // Single format (non-streaming)
 * const result = await transformToFormat('Complex text here', 'bullets')
 *
 * // Multiple formats (non-streaming)
 * const results = await transformToMultipleFormats('Complex text', ['bullets', 'qa'])
 *
 * // Multiple formats (streaming)
 * await transformToMultipleFormatsStreaming(
 *   'Complex text',
 *   ['bullets', 'qa'],
 *   (format, content, isComplete) => {
 *     console.log(`${format}: ${content} (${isComplete ? 'complete' : 'streaming'})`)
 *   }
 * )
 * ```
 */
export const useFormatTransform = (
  autoInitialize = false,
  config?: FormatTransformConfig
): UseFormatTransformReturn => {
  const [state, setState] = useState<UseFormatTransformState>({
    availability: null,
    isInitializing: false,
    isTransforming: false,
    isReady: false,
    error: null,
    downloadProgress: null,
    formatProgress: new Map(),
  })

  const serviceRef = useRef<FormatTransformService | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const lastRequestTimeRef = useRef<number>(0)

  const ensureRequestSpacing = useCallback(async () => {
    const lastRequestTime = lastRequestTimeRef.current
    if (lastRequestTime > 0) {
      const elapsed = Date.now() - lastRequestTime
      if (elapsed < REQUEST_DEBOUNCE_MS) {
        await new Promise<void>((resolve) =>
          setTimeout(resolve, REQUEST_DEBOUNCE_MS - elapsed)
        )
      }
    }

    lastRequestTimeRef.current = Date.now()
  }, [])

  // Check availability on mount and poll if downloading
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null
    let isUnmounted = false

    const checkAvailability = async () => {
      if (isUnmounted) return

      try {
        const availability = await checkPromptAvailability()
        // Accept both 'available' and 'readily' as ready states
        const isApiReady = availability === 'available' || availability === 'readily'

        setState((prev) => ({
          ...prev,
          availability,
          isReady: isApiReady && serviceRef.current?.isInitialized === true,
        }))

        // If downloading, poll every 2 seconds to detect when download completes
        if (availability === 'downloadable' && !intervalId) {
          intervalId = setInterval(() => {
            checkAvailability()
          }, 2000)
        }

        // Stop polling when API becomes ready or unavailable
        if ((isApiReady || availability === 'unavailable') && intervalId) {
          clearInterval(intervalId)
          intervalId = null
        }
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error : new Error('Failed to check availability'),
        }))
      }
    }

    checkAvailability()

    return () => {
      isUnmounted = true
      if (intervalId) {
        clearInterval(intervalId)
      }
    }
  }, [])

  // Auto-initialize if requested
  useEffect(() => {
    const isApiReady = state.availability === 'available' || state.availability === 'readily'
    if (autoInitialize && isApiReady && !serviceRef.current) {
      initialize(config).catch((error) => {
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
      if (serviceRef.current) {
        serviceRef.current.destroy().catch(() => {
          // Ignore cleanup errors
        })
        serviceRef.current = null
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
    }
  }, [])

  const initialize = useCallback(
    async (initConfig?: FormatTransformConfig) => {
      // Clean up existing service
      if (serviceRef.current) {
        await serviceRef.current.destroy()
        serviceRef.current = null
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
        const mergedConfig: FormatTransformConfig = {
          ...initConfig,
          monitor: (progress) => {
            setState((prev) => ({
              ...prev,
              downloadProgress: progress,
            }))
            initConfig?.monitor?.(progress)
          },
        }

        const service = new FormatTransformService(mergedConfig)
        await service.initialize()
        serviceRef.current = service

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
          error:
            error instanceof Error ? error : new Error('Failed to initialize format transform service'),
          downloadProgress: null,
        }))
        throw error
      } finally {
        abortControllerRef.current = null
      }
    },
    []
  )

  const transformToFormat = useCallback(
    async (content: string, format: FormatType, options?: TransformOptions): Promise<string> => {
      if (!serviceRef.current) {
        throw new Error('Format transform service not initialized. Call initialize() first.')
      }

      await ensureRequestSpacing()

      setState((prev) => ({ ...prev, isTransforming: true, error: null }))

      try {
        const result = await serviceRef.current.transformToFormat(content, format, options)
        setState((prev) => ({ ...prev, isTransforming: false }))
        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isTransforming: false,
          error: error instanceof Error ? error : new Error('Failed to transform content'),
        }))
        throw error
      }
    },
    [ensureRequestSpacing]
  )

  const transformToFormatStreaming = useCallback(
    async (
      content: string,
      format: FormatType,
      onChunk: (chunk: string) => void,
      options?: TransformOptions
    ): Promise<void> => {
      if (!serviceRef.current) {
        throw new Error('Format transform service not initialized. Call initialize() first.')
      }

      await ensureRequestSpacing()

      setState((prev) => ({ ...prev, isTransforming: true, error: null }))

      try {
        const stream = serviceRef.current.transformToFormatStreaming(content, format, options)

        for await (const chunk of stream) {
          onChunk(chunk)
        }

        setState((prev) => ({ ...prev, isTransforming: false }))
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isTransforming: false,
          error: error instanceof Error ? error : new Error('Failed to stream transform'),
        }))
        throw error
      }
    },
    [ensureRequestSpacing]
  )

  const transformToMultipleFormats = useCallback(
    async (
      content: string,
      formats: FormatType[],
      options?: TransformOptions
    ): Promise<Record<FormatType, string>> => {
      if (!serviceRef.current) {
        throw new Error('Format transform service not initialized. Call initialize() first.')
      }

      setState((prev) => ({
        ...prev,
        isTransforming: true,
        error: null,
        formatProgress: new Map(),
      }))

      await ensureRequestSpacing()

      try {
        const results = await serviceRef.current.transformToMultipleFormats(content, formats, options)

        setState((prev) => ({ ...prev, isTransforming: false, formatProgress: new Map() }))
        return results
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isTransforming: false,
          error: error instanceof Error ? error : new Error('Failed to transform content to multiple formats'),
          formatProgress: new Map(),
        }))
        throw error
      }
    },
    [ensureRequestSpacing]
  )

  const transformToMultipleFormatsStreaming = useCallback(
    async (
      content: string,
      formats: FormatType[],
      onUpdate: (format: FormatType, content: string, isComplete: boolean) => void,
      options?: TransformOptions
    ): Promise<void> => {
      if (!serviceRef.current) {
        throw new Error('Format transform service not initialized. Call initialize() first.')
      }

      setState((prev) => ({
        ...prev,
        isTransforming: true,
        error: null,
        formatProgress: new Map(formats.map((f) => [f, 0])),
      }))

      await ensureRequestSpacing()

      try {
        const stream = serviceRef.current.transformToMultipleFormatsStreaming(content, formats, options)

        for await (const update of stream) {
          onUpdate(update.format, update.content, update.isComplete)

          // Update progress
          setState((prev) => {
            const newProgress = new Map(prev.formatProgress)
            newProgress.set(update.format, update.isComplete ? 100 : 50)
            return { ...prev, formatProgress: newProgress }
          })
        }

        setState((prev) => ({ ...prev, isTransforming: false, formatProgress: new Map() }))
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isTransforming: false,
          error: error instanceof Error ? error : new Error('Failed to stream multi-format transform'),
          formatProgress: new Map(),
        }))
        throw error
      }
    },
    [ensureRequestSpacing]
  )

  const destroy = useCallback(() => {
    if (serviceRef.current) {
      serviceRef.current.destroy().catch(() => {
        // Ignore cleanup errors
      })
      serviceRef.current = null
    }
    lastRequestTimeRef.current = 0
    setState((prev) => ({
      ...prev,
      isReady: false,
      isTransforming: false,
      formatProgress: new Map(),
    }))
  }, [])

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
  }, [])

  return {
    ...state,
    initialize,
    transformToFormat,
    transformToFormatStreaming,
    transformToMultipleFormats,
    transformToMultipleFormatsStreaming,
    destroy,
    clearError,
  }
}
