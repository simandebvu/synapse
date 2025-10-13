import { useState, useCallback, useRef, useEffect } from 'react'
import {
  extractContentFromURL,
  ContentExtractionError,
  isLikelyURL,
} from '@/lib/content-extraction'
import type { ExtractedContent, ContentExtractionOptions } from '@/lib/content-extraction'

/**
 * Extraction state
 */
export type ExtractionState = 'idle' | 'validating' | 'loading' | 'success' | 'error'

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

  /** Extract content from URL */
  extract: (url: string, options?: ContentExtractionOptions) => Promise<void>

  /** Clear current content and reset state */
  clear: () => void

  /** Cancel ongoing extraction */
  cancel: () => void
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

  // Ref to track abort controller
  const abortControllerRef = useRef<AbortController | null>(null)

  /**
   * Extract content from URL
   */
  const extract = useCallback(async (url: string, options: ContentExtractionOptions = {}) => {
    // Quick validation
    if (!isLikelyURL(url)) {
      setState('error')
      setError(
        new ContentExtractionError(
          'Please enter a valid URL (e.g., https://example.com)',
          'INVALID_URL'
        )
      )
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
      // Extract content
      const extractedContent = await extractContentFromURL(url, {
        ...options,
        signal: controller.signal,
      })

      // Check if aborted
      if (controller.signal.aborted) {
        return
      }

      // Update state
      setState('success')
      setContent(extractedContent)
      setError(null)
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
    } finally {
      // Clear controller if it's the current one
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null
      }
    }
  }, [])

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
    extract,
    clear,
    cancel,
  }
}
