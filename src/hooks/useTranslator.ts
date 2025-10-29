import { useCallback, useEffect, useRef, useState } from 'react'
import {
  TranslatorService,
  type TranslatorServiceConfig,
  type TranslateOptions,
  type TranslateRequestOptions,
  type TranslationResult,
  type TranslationChunkEvent,
} from '@/lib/chrome-ai/services/TranslatorService'
import { checkTranslatorAvailability } from '@/lib/chrome-ai/translator'
import type {
  AICapabilityAvailability,
  AITranslatorLanguage,
  AILanguageDetectionResult,
} from '@/lib/chrome-ai/types'
import type {
  OperationProgress,
  StreamingProgress,
  ChunkProgress,
} from '@/lib/chrome-ai/types/progress'
import {
  createOperationProgress,
  calculateStreamingProgress,
  calculateChunkProgress,
} from '@/lib/chrome-ai/utils/progressCalculator'

export interface UseTranslatorState {
  /** Current availability status of the Translator API */
  availability: AICapabilityAvailability | null

  /** Whether the service is being initialized */
  isInitializing: boolean

  /** Whether a translation operation is in progress */
  isTranslating: boolean

  /** Whether a language detection operation is in progress */
  isDetecting: boolean

  /** Whether the service is ready to use */
  isReady: boolean

  /** Error from the last operation, if any */
  error: Error | null

  /** Download progress for model (when availability is 'downloadable') */
  downloadProgress: { loaded: number; total: number } | null

  /** Current operation progress (for non-streaming operations) */
  operationProgress: OperationProgress | null

  /** Chunk progress (for chunked translations) */
  chunkProgress: ChunkProgress | null

  /** Streaming progress (for streaming operations) */
  streamingProgress: StreamingProgress | null

  /** Current language pair (if translator is initialized) */
  currentLanguagePair: {
    source: AITranslatorLanguage
    target: AITranslatorLanguage
  } | null
}

export interface TranslateWithProgressOptions extends TranslateRequestOptions {
  /** Callback for detailed operation progress updates */
  onProgress?: (progress: OperationProgress, error?: Error) => void

  /** Callback for chunk progress updates */
  onChunkProgress?: (progress: ChunkProgress, error?: Error) => void
}

export interface TranslateStreamWithProgressOptions extends TranslateOptions {
  /** Callback for streaming progress updates */
  onStreamingProgress?: (progress: StreamingProgress) => void
}

export interface UseTranslatorActions {
  /** Initialize the translator service with options */
  initialize: (config?: TranslatorServiceConfig) => void

  /** Detect the language of the given text */
  detectLanguage: (text: string) => Promise<AILanguageDetectionResult[]>

  /**
   * Translate text with detailed metadata
   * Returns full translation result with reading level, idioms, chunks, etc.
   */
  translateDetailed: (
    text: string,
    options: TranslateWithProgressOptions
  ) => Promise<TranslationResult>

  /**
   * Translate text (simple)
   * Returns only the translated text
   */
  translate: (text: string, options: TranslateWithProgressOptions) => Promise<string>

  /**
   * Translate text with streaming output
   * Calls onChunk for each chunk of translated text
   */
  translateStream: (
    text: string,
    onChunk: (chunk: string) => void,
    options: TranslateStreamWithProgressOptions
  ) => Promise<void>

  /**
   * Detect language and translate in one operation
   * Automatically detects source language and translates to target
   */
  detectAndTranslate: (
    text: string,
    targetLanguage: AITranslatorLanguage,
    options?: Omit<TranslateWithProgressOptions, 'targetLanguage' | 'sourceLanguage'>
  ) => Promise<TranslationResult & { confidence: number }>

  /** Destroy the current service instance */
  destroy: () => void

  /** Clear the current error */
  clearError: () => void

  /** Clear progress state */
  clearProgress: () => void
}

export type UseTranslatorReturn = UseTranslatorState & UseTranslatorActions

/**
 * React hook for using the TranslatorService
 *
 * @param autoInitialize - Whether to automatically initialize the service on mount
 * @param config - Default configuration for the service
 * @returns State and actions for translation
 *
 * @example
 * ```tsx
 * const { isReady, translate, detectLanguage } = useTranslator(true, {
 *   enableRetry: true,
 *   enableValidation: true
 * })
 *
 * // Detect language
 * const detected = await detectLanguage('Hello world')
 *
 * // Translate
 * const result = await translate('Hello world', {
 *   sourceLanguage: 'en',
 *   targetLanguage: 'es'
 * })
 *
 * // Translate with progress tracking
 * const translated = await translate('Long text...', {
 *   sourceLanguage: 'en',
 *   targetLanguage: 'es',
 *   onProgress: (progress) => console.log(progress.percentage),
 *   onChunkProgress: (chunk) => console.log(`Chunk ${chunk.currentChunk}/${chunk.totalChunks}`)
 * })
 * ```
 */
export const useTranslator = (
  autoInitialize = false,
  config?: TranslatorServiceConfig
): UseTranslatorReturn => {
  const [state, setState] = useState<UseTranslatorState>({
    availability: null,
    isInitializing: false,
    isTranslating: false,
    isDetecting: false,
    isReady: false,
    error: null,
    downloadProgress: null,
    operationProgress: null,
    chunkProgress: null,
    streamingProgress: null,
    currentLanguagePair: null,
  })

  const serviceRef = useRef<TranslatorService | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Check availability on mount
  useEffect(() => {
    const checkAvailability = async () => {
      try {
        // Check translator availability for a common language pair (en-es)
        const availability = await checkTranslatorAvailability('en', 'es')
        setState((prev) => ({
          ...prev,
          availability,
          isReady: (availability === 'available' || availability === 'readily') && prev.isInitializing === false,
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
    const isApiReady = state.availability === 'available' || state.availability === 'readily'
    if (autoInitialize && isApiReady && !serviceRef.current) {
      initialize(config)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoInitialize, state.availability])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (serviceRef.current) {
        serviceRef.current.destroy()
        serviceRef.current = null
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
    }
  }, [])

  const initialize = useCallback(
    (initConfig?: TranslatorServiceConfig) => {
      // Clean up existing service
      if (serviceRef.current) {
        serviceRef.current.destroy()
        serviceRef.current = null
      }

      setState((prev) => ({
        ...prev,
        isInitializing: true,
        error: null,
        downloadProgress: null,
      }))

      try {
        const mergedConfig: TranslatorServiceConfig = {
          ...initConfig,
          monitor: (progress) => {
            setState((prev) => ({
              ...prev,
              downloadProgress: progress,
            }))
            initConfig?.monitor?.(progress)
          },
        }

        const service = new TranslatorService(mergedConfig)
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
          error: error instanceof Error ? error : new Error('Failed to initialize translator service'),
          downloadProgress: null,
        }))
        throw error
      }
    },
    []
  )

  const detectLanguage = useCallback(
    async (text: string): Promise<AILanguageDetectionResult[]> => {
      if (!serviceRef.current) {
        throw new Error('Translator service not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isDetecting: true, error: null }))

      try {
        const results = await serviceRef.current.detectLanguage(text)
        setState((prev) => ({ ...prev, isDetecting: false }))
        return results
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isDetecting: false,
          error: error instanceof Error ? error : new Error('Failed to detect language'),
        }))
        throw error
      }
    },
    []
  )

  const translateDetailed = useCallback(
    async (
      text: string,
      options: TranslateWithProgressOptions
    ): Promise<TranslationResult> => {
      if (!serviceRef.current) {
        throw new Error('Translator service not initialized. Call initialize() first.')
      }

      const startTime = Date.now()
      const { onProgress, onChunkProgress, onChunk, ...translateOptions } = options

      // Initial progress
      const initialProgress = createOperationProgress(
        'initializing',
        0,
        1,
        'Preparing translation...'
      )
      setState((prev) => ({
        ...prev,
        isTranslating: true,
        error: null,
        operationProgress: initialProgress,
        chunkProgress: null,
      }))
      onProgress?.(initialProgress)

      try {
        // Processing progress
        const processingProgress = createOperationProgress(
          'processing',
          1,
          1,
          'Translating...',
          { startTime, inputLength: text.length }
        )
        setState((prev) => ({ ...prev, operationProgress: processingProgress }))
        onProgress?.(processingProgress)

        // Wrap onChunk to track chunk progress
        const wrappedOnChunk = (event: TranslationChunkEvent) => {
          // Calculate chunk progress
          const chunkProg = calculateChunkProgress(
            event.index + 1, // 1-indexed
            options.chunkSize || 1, // Estimate - we don't know total chunks ahead of time
            100, // Assume chunk is complete when callback fires
            event.sourceText.length
          )

          setState((prev) => ({ ...prev, chunkProgress: chunkProg }))
          onChunkProgress?.(chunkProg)

          // Call original onChunk if provided
          onChunk?.(event)
        }

        const result = await serviceRef.current.translateDetailed(text, {
          ...translateOptions,
          onChunk: wrappedOnChunk,
        })

        // Update language pair
        setState((prev) => ({
          ...prev,
          currentLanguagePair: {
            source: result.sourceLanguage,
            target: result.targetLanguage,
          },
        }))

        // Complete progress
        const completeProgress = createOperationProgress(
          'complete',
          1,
          1,
          'Translation complete',
          {
            startTime,
            endTime: Date.now(),
            inputLength: text.length,
            outputLength: result.translatedText.length,
            chunks: result.chunks.length,
          }
        )
        setState((prev) => ({
          ...prev,
          isTranslating: false,
          operationProgress: completeProgress,
        }))
        onProgress?.(completeProgress)

        // Clear progress after a delay
        setTimeout(() => {
          setState((prev) => ({
            ...prev,
            operationProgress: null,
            chunkProgress: null,
          }))
        }, 1000)

        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isTranslating: false,
          operationProgress: null,
          chunkProgress: null,
          error: error instanceof Error ? error : new Error('Failed to translate'),
        }))
        const failedProgress = createOperationProgress('complete', 0, 1, 'Translation failed')
        onProgress?.(failedProgress, error as Error)
        throw error
      }
    },
    []
  )

  const translate = useCallback(
    async (text: string, options: TranslateWithProgressOptions): Promise<string> => {
      const result = await translateDetailed(text, options)
      return result.translatedText
    },
    [translateDetailed]
  )

  const translateStream = useCallback(
    async (
      text: string,
      onChunk: (chunk: string) => void,
      options: TranslateStreamWithProgressOptions
    ): Promise<void> => {
      if (!serviceRef.current) {
        throw new Error('Translator service not initialized. Call initialize() first.')
      }

      const startTime = Date.now()
      const { onStreamingProgress, ...translateOptions } = options

      setState((prev) => ({
        ...prev,
        isTranslating: true,
        error: null,
        streamingProgress: {
          bytesReceived: 0,
          chunksReceived: 0,
          isComplete: false,
        },
      }))

      try {
        const stream = serviceRef.current.translateStream(text, translateOptions)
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
          isTranslating: false,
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
          isTranslating: false,
          streamingProgress: null,
          error: error instanceof Error ? error : new Error('Failed to stream translation'),
        }))
        throw error
      }
    },
    []
  )

  const detectAndTranslate = useCallback(
    async (
      text: string,
      targetLanguage: AITranslatorLanguage,
      options: Omit<TranslateWithProgressOptions, 'targetLanguage' | 'sourceLanguage'> = {}
    ): Promise<TranslationResult & { confidence: number }> => {
      if (!serviceRef.current) {
        throw new Error('Translator service not initialized. Call initialize() first.')
      }

      const startTime = Date.now()
      const { onProgress, onChunkProgress, onChunk, ...translateOptions } = options

      // Stage 1: Detecting language
      const detectProgress = createOperationProgress(
        'initializing',
        0,
        2,
        'Detecting language...'
      )
      setState((prev) => ({
        ...prev,
        isTranslating: true,
        isDetecting: true,
        error: null,
        operationProgress: detectProgress,
      }))
      onProgress?.(detectProgress)

      try {
        // Wrap onChunk to track chunk progress
        const wrappedOnChunk = onChunk
          ? (event: TranslationChunkEvent) => {
              const chunkProg = calculateChunkProgress(
                event.index + 1,
                options.chunkSize || 1,
                100,
                event.sourceText.length
              )
              setState((prev) => ({ ...prev, chunkProgress: chunkProg }))
              onChunkProgress?.(chunkProg)
              onChunk(event)
            }
          : undefined

        // Stage 2: Translating
        const translateProgress = createOperationProgress(
          'processing',
          1,
          2,
          'Translating...',
          { startTime }
        )
        setState((prev) => ({ ...prev, isDetecting: false, operationProgress: translateProgress }))
        onProgress?.(translateProgress)

        const result = await serviceRef.current.detectAndTranslate(text, targetLanguage, {
          ...translateOptions,
          onChunk: wrappedOnChunk,
        })

        // Update language pair
        setState((prev) => ({
          ...prev,
          currentLanguagePair: {
            source: result.sourceLanguage,
            target: result.targetLanguage,
          },
        }))

        // Complete progress
        const completeProgress = createOperationProgress(
          'complete',
          2,
          2,
          'Translation complete',
          {
            startTime,
            endTime: Date.now(),
            inputLength: text.length,
            outputLength: result.translatedText.length,
            detectedLanguage: result.detectedLanguage,
            confidence: result.confidence,
          }
        )
        setState((prev) => ({
          ...prev,
          isTranslating: false,
          isDetecting: false,
          operationProgress: completeProgress,
        }))
        onProgress?.(completeProgress)

        // Clear progress after a delay
        setTimeout(() => {
          setState((prev) => ({
            ...prev,
            operationProgress: null,
            chunkProgress: null,
          }))
        }, 1000)

        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isTranslating: false,
          isDetecting: false,
          operationProgress: null,
          chunkProgress: null,
          error: error instanceof Error ? error : new Error('Failed to detect and translate'),
        }))
        const failedProgress = createOperationProgress('complete', 0, 2, 'Operation failed')
        onProgress?.(failedProgress, error as Error)
        throw error
      }
    },
    []
  )

  const destroy = useCallback(() => {
    if (serviceRef.current) {
      serviceRef.current.destroy()
      serviceRef.current = null
    }
    setState((prev) => ({
      ...prev,
      isReady: false,
      isTranslating: false,
      isDetecting: false,
      currentLanguagePair: null,
    }))
  }, [])

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
  }, [])

  const clearProgress = useCallback(() => {
    setState((prev) => ({
      ...prev,
      operationProgress: null,
      chunkProgress: null,
      streamingProgress: null,
    }))
  }, [])

  return {
    ...state,
    initialize,
    detectLanguage,
    translateDetailed,
    translate,
    translateStream,
    detectAndTranslate,
    destroy,
    clearError,
    clearProgress,
  }
}
