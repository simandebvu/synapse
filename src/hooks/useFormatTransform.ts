import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FormatTransformService,
  type FormatTransformConfig,
  type TransformOptions,
} from '@/lib/chrome-ai/services/FormatTransformService'
import { checkPromptAvailability } from '@/lib/chrome-ai/prompt'
import type { AICapabilityAvailability, FormatType } from '@/lib/chrome-ai/types'
import type {
  OperationProgress,
  StreamingProgress,
  MultiFormatProgress,
  AggregateProgress,
} from '@/lib/chrome-ai/types/progress'
import {
  createOperationProgress,
  calculateStreamingProgress,
  aggregateMultiFormatProgress,
} from '@/lib/chrome-ai/utils/progressCalculator'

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

  /** Progress tracking for multi-format transformations (legacy - number percentages) */
  formatProgress: Map<FormatType, number>

  /** Current operation progress (for single-format operations) */
  operationProgress: OperationProgress | null

  /** Streaming progress (for streaming operations) */
  streamingProgress: StreamingProgress | null

  /** Multi-format progress (for detailed multi-format tracking) */
  multiFormatProgress: Map<FormatType, MultiFormatProgress>

  /** Aggregated progress across all formats */
  aggregateProgress: AggregateProgress | null
}

export interface TransformWithProgressOptions extends TransformOptions {
  /** Callback for detailed operation progress updates */
  onProgress?: (progress: OperationProgress, error?: Error) => void
}

export interface TransformStreamWithProgressOptions extends TransformOptions {
  /** Callback for streaming progress updates */
  onStreamingProgress?: (progress: StreamingProgress) => void
}

export interface MultiFormatProgressOptions extends TransformOptions {
  /** Callback for individual format progress updates */
  onFormatProgress?: (format: FormatType, progress: MultiFormatProgress) => void

  /** Callback for aggregate progress updates */
  onAggregateProgress?: (progress: AggregateProgress) => void
}

export interface UseFormatTransformActions {
  /** Initialize the format transform service with options */
  initialize: (config?: FormatTransformConfig) => Promise<void>

  /** Transform content to a single format without streaming */
  transformToFormat: (
    content: string,
    format: FormatType,
    options?: TransformWithProgressOptions
  ) => Promise<string>

  /** Transform content to a single format with streaming */
  transformToFormatStreaming: (
    content: string,
    format: FormatType,
    onChunk: (chunk: string) => void,
    options?: TransformStreamWithProgressOptions
  ) => Promise<void>

  /** Transform content to multiple formats sequentially without streaming */
  transformToMultipleFormats: (
    content: string,
    formats: FormatType[],
    options?: MultiFormatProgressOptions
  ) => Promise<Record<FormatType, string>>

  /**
   * Transform content to multiple formats with streaming
   * Calls onUpdate for each chunk and format completion
   */
  transformToMultipleFormatsStreaming: (
    content: string,
    formats: FormatType[],
    onUpdate: (format: FormatType, content: string, isComplete: boolean) => void,
    options?: MultiFormatProgressOptions
  ) => Promise<void>

  /** Destroy the current service instance */
  destroy: () => void

  /** Clear the current error */
  clearError: () => void

  /** Clear progress state */
  clearProgress: () => void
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
    operationProgress: null,
    streamingProgress: null,
    multiFormatProgress: new Map(),
    aggregateProgress: null,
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
    async (content: string, format: FormatType, options?: TransformWithProgressOptions): Promise<string> => {
      if (!serviceRef.current) {
        throw new Error('Format transform service not initialized. Call initialize() first.')
      }

      await ensureRequestSpacing()

      const startTime = Date.now()
      const { onProgress, ...transformOptions } = options || {}

      // Initial progress
      const initialProgress = createOperationProgress(
        'initializing',
        0,
        1,
        `Preparing to transform to ${format}...`
      )
      setState((prev) => ({
        ...prev,
        isTransforming: true,
        error: null,
        operationProgress: initialProgress,
      }))
      onProgress?.(initialProgress)

      try {
        // Processing progress
        const processingProgress = createOperationProgress(
          'processing',
          1,
          1,
          `Transforming to ${format}...`,
          { startTime, format, inputLength: content.length }
        )
        setState((prev) => ({ ...prev, operationProgress: processingProgress }))
        onProgress?.(processingProgress)

        const result = await serviceRef.current.transformToFormat(content, format, transformOptions)

        // Complete progress
        const completeProgress = createOperationProgress(
          'complete',
          1,
          1,
          `Transformation to ${format} complete`,
          {
            startTime,
            endTime: Date.now(),
            format,
            inputLength: content.length,
            outputLength: result.length,
          }
        )
        setState((prev) => ({
          ...prev,
          isTransforming: false,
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
          isTransforming: false,
          operationProgress: null,
          error: error instanceof Error ? error : new Error('Failed to transform content'),
        }))
        const failedProgress = createOperationProgress('complete', 0, 1, 'Transformation failed')
        onProgress?.(failedProgress, error as Error)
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
      options?: TransformStreamWithProgressOptions
    ): Promise<void> => {
      if (!serviceRef.current) {
        throw new Error('Format transform service not initialized. Call initialize() first.')
      }

      await ensureRequestSpacing()

      const startTime = Date.now()
      const { onStreamingProgress, ...transformOptions } = options || {}

      setState((prev) => ({
        ...prev,
        isTransforming: true,
        error: null,
        streamingProgress: {
          bytesReceived: 0,
          chunksReceived: 0,
          isComplete: false,
        },
      }))

      try {
        const stream = serviceRef.current.transformToFormatStreaming(content, format, transformOptions)
        let bytesReceived = 0
        let chunksReceived = 0
        let accumulatedText = ''

        for await (const chunk of stream) {
          bytesReceived += chunk.length
          chunksReceived += 1
          accumulatedText += chunk

          // Update streaming progress
          const progress = calculateStreamingProgress(
            bytesReceived,
            chunksReceived,
            startTime,
            undefined,
            accumulatedText
          )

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
          isTransforming: false,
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
          isTransforming: false,
          streamingProgress: null,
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
      options?: MultiFormatProgressOptions
    ): Promise<Record<FormatType, string>> => {
      if (!serviceRef.current) {
        throw new Error('Format transform service not initialized. Call initialize() first.')
      }

      const { onFormatProgress, onAggregateProgress, ...transformOptions } = options || {}
      const startTime = Date.now()

      // Initialize multi-format progress
      const initialProgress = new Map<FormatType, MultiFormatProgress>(
        formats.map((format) => [
          format,
          {
            format,
            status: 'pending',
            percentage: 0,
            startTime,
          },
        ])
      )

      setState((prev) => ({
        ...prev,
        isTransforming: true,
        error: null,
        formatProgress: new Map(),
        multiFormatProgress: initialProgress,
        aggregateProgress: aggregateMultiFormatProgress(initialProgress),
      }))

      await ensureRequestSpacing()

      try {
        const results: Record<string, string> = {}

        // Process formats sequentially
        for (let i = 0; i < formats.length; i++) {
          const format = formats[i]

          // Update format to processing
          setState((prev) => {
            const newProgress = new Map(prev.multiFormatProgress)
            newProgress.set(format, {
              format,
              status: 'processing',
              percentage: 0,
              startTime: Date.now(),
            })
            const aggregate = aggregateMultiFormatProgress(newProgress)
            return {
              ...prev,
              multiFormatProgress: newProgress,
              aggregateProgress: aggregate,
            }
          })

          const formatProgress = initialProgress.get(format)!
          onFormatProgress?.(format, { ...formatProgress, status: 'processing' })

          try {
            // Transform this format
            const result = await serviceRef.current.transformToFormat(content, format, transformOptions)
            results[format] = result

            // Update format to complete
            setState((prev) => {
              const newProgress = new Map(prev.multiFormatProgress)
              newProgress.set(format, {
                format,
                status: 'complete',
                percentage: 100,
                startTime: formatProgress.startTime!,
                endTime: Date.now(),
              })
              const aggregate = aggregateMultiFormatProgress(newProgress)
              onAggregateProgress?.(aggregate)
              return {
                ...prev,
                formatProgress: new Map(prev.formatProgress).set(format, 100),
                multiFormatProgress: newProgress,
                aggregateProgress: aggregate,
              }
            })

            const completeProgress: MultiFormatProgress = {
              format,
              status: 'complete',
              percentage: 100,
              startTime: formatProgress.startTime!,
              endTime: Date.now(),
            }
            onFormatProgress?.(format, completeProgress)
          } catch (formatError) {
            // Mark format as error
            setState((prev) => {
              const newProgress = new Map(prev.multiFormatProgress)
              newProgress.set(format, {
                format,
                status: 'error',
                percentage: 0,
                error: formatError as Error,
                startTime: formatProgress.startTime!,
                endTime: Date.now(),
              })
              const aggregate = aggregateMultiFormatProgress(newProgress)
              return {
                ...prev,
                multiFormatProgress: newProgress,
                aggregateProgress: aggregate,
              }
            })

            const errorProgress: MultiFormatProgress = {
              format,
              status: 'error',
              percentage: 0,
              error: formatError as Error,
              startTime: formatProgress.startTime!,
              endTime: Date.now(),
            }
            onFormatProgress?.(format, errorProgress)

            // Continue with other formats
          }
        }

        // Clear progress after a delay
        setTimeout(() => {
          setState((prev) => ({
            ...prev,
            formatProgress: new Map(),
            multiFormatProgress: new Map(),
            aggregateProgress: null,
          }))
        }, 1000)

        setState((prev) => ({ ...prev, isTransforming: false }))
        return results as Record<FormatType, string>
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isTransforming: false,
          error: error instanceof Error ? error : new Error('Failed to transform content to multiple formats'),
          formatProgress: new Map(),
          multiFormatProgress: new Map(),
          aggregateProgress: null,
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
      options?: MultiFormatProgressOptions
    ): Promise<void> => {
      if (!serviceRef.current) {
        throw new Error('Format transform service not initialized. Call initialize() first.')
      }

      const { onFormatProgress, onAggregateProgress, ...transformOptions } = options || {}
      const startTime = Date.now()

      // Initialize multi-format progress
      const initialProgress = new Map<FormatType, MultiFormatProgress>(
        formats.map((format) => [
          format,
          {
            format,
            status: 'pending',
            percentage: 0,
            startTime,
          },
        ])
      )

      setState((prev) => ({
        ...prev,
        isTransforming: true,
        error: null,
        formatProgress: new Map(formats.map((f) => [f, 0])),
        multiFormatProgress: initialProgress,
        aggregateProgress: aggregateMultiFormatProgress(initialProgress),
      }))

      await ensureRequestSpacing()

      try {
        const stream = serviceRef.current.transformToMultipleFormatsStreaming(content, formats, transformOptions)
        const accumulatedContent = new Map<FormatType, string>()

        for await (const update of stream) {
          // Accumulate content for each format
          const currentContent = accumulatedContent.get(update.format) || ''
          const newContent = currentContent + update.content
          accumulatedContent.set(update.format, newContent)

          // Update multi-format progress
          setState((prev) => {
            const newProgress = new Map(prev.multiFormatProgress)
            const existingProgress = newProgress.get(update.format)

            newProgress.set(update.format, {
              format: update.format,
              status: update.isComplete ? 'complete' : 'processing',
              percentage: update.isComplete ? 100 : 50,
              partialResult: newContent,
              startTime: existingProgress?.startTime || Date.now(),
              endTime: update.isComplete ? Date.now() : undefined,
            })

            const aggregate = aggregateMultiFormatProgress(newProgress)

            return {
              ...prev,
              formatProgress: new Map(prev.formatProgress).set(
                update.format,
                update.isComplete ? 100 : 50
              ),
              multiFormatProgress: newProgress,
              aggregateProgress: aggregate,
            }
          })

          // Notify callbacks
          const formatProgress = initialProgress.get(update.format)!
          const updatedProgress: MultiFormatProgress = {
            format: update.format,
            status: update.isComplete ? 'complete' : 'processing',
            percentage: update.isComplete ? 100 : 50,
            partialResult: newContent,
            startTime: formatProgress.startTime!,
            endTime: update.isComplete ? Date.now() : undefined,
          }
          onFormatProgress?.(update.format, updatedProgress)

          // Update aggregate progress
          const currentState = await new Promise<UseFormatTransformState>((resolve) => {
            setState((prev) => {
              resolve(prev)
              return prev
            })
          })
          if (currentState.aggregateProgress) {
            onAggregateProgress?.(currentState.aggregateProgress)
          }

          onUpdate(update.format, update.content, update.isComplete)
        }

        // Clear progress after a delay
        setTimeout(() => {
          setState((prev) => ({
            ...prev,
            formatProgress: new Map(),
            multiFormatProgress: new Map(),
            aggregateProgress: null,
          }))
        }, 1000)

        setState((prev) => ({ ...prev, isTransforming: false }))
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isTransforming: false,
          error: error instanceof Error ? error : new Error('Failed to stream multi-format transform'),
          formatProgress: new Map(),
          multiFormatProgress: new Map(),
          aggregateProgress: null,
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

  const clearProgress = useCallback(() => {
    setState((prev) => ({
      ...prev,
      operationProgress: null,
      streamingProgress: null,
      multiFormatProgress: new Map(),
      aggregateProgress: null,
    }))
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
    clearProgress,
  }
}
