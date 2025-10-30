import { useState, useCallback, useRef, useEffect } from 'react'
import {
  extractContentFromURL,
  ContentExtractionError,
  isLikelyURL,
} from '@/lib/content-extraction'
import type { ExtractedContent, ContentExtractionOptions } from '@/lib/content-extraction'
import type { OperationProgress } from '@/lib/chrome-ai/types/progress'
import { createOperationProgress } from '@/lib/chrome-ai/utils/progressCalculator'

/**
 * Extraction state
 */
export type ExtractionState = 'idle' | 'validating' | 'loading' | 'success' | 'error'

/**
 * Content extraction options with progress tracking
 */
export interface ContentExtractionWithProgressOptions extends ContentExtractionOptions {
  /** Callback for detailed progress updates */
  onProgress?: (progress: OperationProgress, error?: Error) => void
}

/**
 * Hook return type
 */
export interface UseContentExtractionResult {
  /** Current extraction state */
  state: ExtractionState

  /** Extracted content (null if not yet extracted or error) */
  content: ExtractedContent | null

  /** Error if extraction failed */
  error: ContentExtractionError | null

  /** Whether currently extracting */
  isLoading: boolean

  /** Whether extraction was successful */
  isSuccess: boolean

  /** Whether there was an error */
  isError: boolean

  /** Current operation progress */
  operationProgress: OperationProgress | null

  /** Extract content from URL */
  extract: (url: string, options?: ContentExtractionWithProgressOptions) => Promise<void>

  /** Clear current content and reset state */
  clear: () => void

  /** Cancel ongoing extraction */
  cancel: () => void

  /** Clear progress state */
  clearProgress: () => void
}

/**
 * Custom hook for extracting content from URLs
 * Manages state, error handling, and cleanup
 *
 * @example
 * ```typescript
 * const { extract, content, isLoading, error, clear } = useContentExtraction()
 *
 * const handleExtract = async (url: string) => {
 *   await extract(url)
 * }
 * ```
 */
export function useContentExtraction(): UseContentExtractionResult {
  const [state, setState] = useState<ExtractionState>('idle')
  const [content, setContent] = useState<ExtractedContent | null>(null)
  const [error, setError] = useState<ContentExtractionError | null>(null)
  const [operationProgress, setOperationProgress] = useState<OperationProgress | null>(null)

  // Ref to track abort controller
  const abortControllerRef = useRef<AbortController | null>(null)

  /**
   * Extract content from URL
   */
  const extract = useCallback(
    async (url: string, options: ContentExtractionWithProgressOptions = {}) => {
      const startTime = Date.now()
      const { onProgress, ...extractOptions } = options

      // Stage 1: Validation
      const validatingProgress = createOperationProgress(
        'initializing',
        0,
        3,
        'Validating URL...',
        { url }
      )
      setOperationProgress(validatingProgress)
      onProgress?.(validatingProgress)

      // Quick validation
      if (!isLikelyURL(url)) {
        setState('error')
        const validationError = new ContentExtractionError(
          'Please enter a valid URL (e.g., https://example.com)',
          'INVALID_URL'
        )
        setError(validationError)
        setOperationProgress(null)
        const failedProgress = createOperationProgress('complete', 0, 3, 'Validation failed')
        onProgress?.(failedProgress, validationError)
        return
      }

      // Cancel any ongoing extraction
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }

      // Create new abort controller
      const controller = new AbortController()
      abortControllerRef.current = controller

      // Reset state
      setState('loading')
      setError(null)
      setContent(null)

      try {
        // Stage 2: Fetching
        const fetchingProgress = createOperationProgress(
          'processing',
          1,
          3,
          'Fetching content from URL...',
          { startTime, url }
        )
        setOperationProgress(fetchingProgress)
        onProgress?.(fetchingProgress)

        // Extract content
        const extractedContent = await extractContentFromURL(url, {
          ...extractOptions,
          signal: controller.signal,
        })

        // Check if aborted
        if (controller.signal.aborted) {
          return
        }

        // Stage 3: Parsing complete
        const parsingProgress = createOperationProgress(
          'finalizing',
          2,
          3,
          'Parsing extracted content...',
          {
            startTime,
            url,
            contentLength: extractedContent.textContent?.length || 0,
          }
        )
        setOperationProgress(parsingProgress)
        onProgress?.(parsingProgress)

        // Stage 4: Complete
        const completeProgress = createOperationProgress(
          'complete',
          3,
          3,
          'Content extraction complete',
          {
            startTime,
            endTime: Date.now(),
            url,
            contentLength: extractedContent.textContent?.length || 0,
            title: extractedContent.title,
            wordCount: extractedContent.textContent?.split(/\s+/).length || 0,
          }
        )
        setOperationProgress(completeProgress)
        onProgress?.(completeProgress)

        // Update state
        setState('success')
        setContent(extractedContent)
        setError(null)

        // Clear progress after a delay
        setTimeout(() => {
          setOperationProgress(null)
        }, 1000)
      } catch (err) {
        // Check if aborted
        if (controller.signal.aborted) {
          return
        }

        // Handle error
        const extractionError =
          err instanceof ContentExtractionError
            ? err
            : new ContentExtractionError('Failed to extract content', 'PARSE_FAILED', err)

        setState('error')
        setError(extractionError)
        setContent(null)
        setOperationProgress(null)
        const failedProgress = createOperationProgress('complete', 0, 3, 'Extraction failed')
        onProgress?.(failedProgress, extractionError)
      } finally {
        // Clear controller if it's the current one
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null
        }
      }
    },
    []
  )

  /**
   * Clear current content and reset to idle
   */
  const clear = useCallback(() => {
    // Cancel ongoing extraction
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }

    setState('idle')
    setContent(null)
    setError(null)
    setOperationProgress(null)
  }, [])

  /**
   * Cancel ongoing extraction
   */
  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }

    setState('idle')
    setOperationProgress(null)
  }, [])

  /**
   * Clear progress state
   */
  const clearProgress = useCallback(() => {
    setOperationProgress(null)
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  return {
    state,
    content,
    error,
    isLoading: state === 'loading' || state === 'validating',
    isSuccess: state === 'success',
    isError: state === 'error',
    operationProgress,
    extract,
    clear,
    cancel,
    clearProgress,
  }
}
